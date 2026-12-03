type CtxInfo = { menuItemId: string | number; selectionText?: string; linkUrl?: string; pageUrl?: string; frameId?: number };

declare const chrome: {
  runtime: {
    getURL(path: string): string;
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(
        cb: (
          message: {
            type?: string; target?: string; text?: string; word?: string; prev?: string; choice?: string; kind?: string; additions?: unknown;
            rule?: string; lang?: string; tone?: string; userWords?: unknown; base?: string; to?: string; mode?: string;
          },
          sender: unknown,
          sendResponse: (response?: unknown) => void,
        ) => boolean | void,
      ): void;
    };
    onInstalled: { addListener(cb: () => void): void };
    openOptionsPage(): Promise<void>;
    onStartup: { addListener(cb: () => void): void };
    getContexts?(filter: {
      contextTypes?: string[];
      documentUrls?: string[];
    }): Promise<Array<{ contextType: string }>>;
  };
  action: { onClicked: { addListener(cb: () => void): void } };
  offscreen: {
    createDocument(opts: { url: string; reasons: string[]; justification: string }): Promise<void>;
  };
  contextMenus: {
    create(o: { id: string; title: string; contexts: string[] }): void;
    removeAll(): Promise<void>;
    onClicked: { addListener(cb: (info: CtxInfo, tab?: { id?: number }) => void): void };
  };
  tabs: {
    create(o: { url: string }): Promise<unknown>;
    sendMessage(tabId: number, message: unknown, options?: { frameId?: number }): Promise<unknown>;
  };
  permissions: {
    request(p: { origins: string[] }): Promise<boolean>;
  };
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(key: string): Promise<void>;
    };
    onChanged: {
      addListener(
        cb: (changes: Record<string, { newValue?: unknown }>, area: string) => void,
      ): void;
    };
  };
};
