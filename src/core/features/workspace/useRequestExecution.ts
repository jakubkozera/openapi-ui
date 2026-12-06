import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { buildRequest, extractOutputs, sendRequest } from "../../lib/api";
import type {
  Credentials,
  Draft,
  Notify,
  OpenApiDocument,
  Operation,
  ResponseData,
  Variables,
} from "../../types";

interface UseRequestExecutionOptions {
  spec: OpenApiDocument;
  server: string;
  credentials: Credentials;
  stateRef: MutableRefObject<{ variables: Variables }>;
  dispatch: (action: any) => void;
  notify: Notify;
}

export function useRequestExecution({
  spec,
  server,
  credentials,
  stateRef,
  dispatch,
  notify,
}: UseRequestExecutionOptions) {
  const [responses, setResponses] = useState<Record<string, ResponseData>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [files, setFiles] = useState<
    Record<string, Record<string, File | undefined>>
  >({});
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(
    () => () => {
      controllers.current.forEach((controller) => controller.abort());
    },
    [],
  );

  function clearTabs(ids: string[]) {
    ids.forEach((id) => controllers.current.get(id)?.abort());
    setResponses((previous) => {
      const next = { ...previous };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setPending((previous) => {
      const next = { ...previous };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setFiles((previous) => {
      const next = { ...previous };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }

  function cancel(operationId: string) {
    controllers.current.get(operationId)?.abort();
  }

  function setFile(operationId: string, name: string, file?: File) {
    setFiles((previous) => ({
      ...previous,
      [operationId]: { ...previous[operationId], [name]: file },
    }));
  }

  async function execute(
    item: Operation,
    draft: Draft,
    variables: Variables,
    signal: AbortSignal,
    requestFiles: Record<string, File | undefined> = {},
  ) {
    let response: ResponseData;
    const started = performance.now();
    try {
      const request = buildRequest(
        item,
        draft,
        server,
        variables,
        credentials,
        spec,
        requestFiles,
      );
      response = await sendRequest(request, signal);
      response.request = `${item.method.toUpperCase()} ${request.url}\n${[...request.options.headers].map(([name, value]) => `${name}: ${/authorization|cookie|key|token|secret/i.test(name) ? "[redacted]" : value}`).join("\n")}`;
    } catch (error) {
      if (
        (error instanceof DOMException && error.name === "AbortError") ||
        signal.aborted
      )
        throw new DOMException("Request cancelled", "AbortError");
      response = {
        ok: false,
        status: 0,
        statusText: "Request failed",
        body: error instanceof Error ? error.message : String(error),
        headers: {},
        duration: Math.round(performance.now() - started),
        size: 0,
      };
    }
    if (signal?.aborted)
      throw new DOMException("Request cancelled", "AbortError");
    setResponses((previous) => ({ ...previous, [item.id]: response }));
    dispatch({
      type: "history",
      entry: {
        id: crypto.randomUUID(),
        operationId: item.id,
        method: item.method,
        path: item.path,
        status: response.status,
        duration: response.duration,
        at: new Date().toISOString(),
      },
    });
    let nextVariables = variables;
    if (response.ok) {
      try {
        nextVariables = extractOutputs(draft.outputs, response.body, variables);
        if (nextVariables !== variables)
          dispatch({ type: "update", patch: { variables: nextVariables } });
      } catch (error) {
        notify(
          `Output variable extraction failed: ${error instanceof Error ? error.message : String(error)}`,
          true,
        );
      }
    }
    return { response, variables: nextVariables };
  }

  async function send(
    operation: Operation | undefined,
    draft: Draft | undefined,
    requestFiles: Record<string, File | undefined>,
  ) {
    if (!operation || !draft) return;
    const id = operation.id;
    if (controllers.current.has(id)) return;
    const controller = new AbortController();
    controllers.current.set(id, controller);
    setPending((previous) => ({ ...previous, [id]: true }));
    try {
      await execute(
        operation,
        draft,
        stateRef.current.variables,
        controller.signal,
        requestFiles,
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        notify("Request cancelled");
      else notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      controllers.current.delete(id);
      setPending((previous) => ({ ...previous, [id]: false }));
    }
  }

  return {
    responses,
    pending,
    files,
    execute,
    send,
    cancel,
    setFile,
    clearTabs,
  };
}
