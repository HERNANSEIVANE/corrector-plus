type CtxInfo = { menuItemId: string | number; selectionText?: string; linkUrl?: string; pageUrl?: string; frameId?: number };

declare const chrome: {
  runtime: {
    id: string;
    getURL(path: string): string;
    getManifest(): { version: string };
    reload(): void;
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(
        cb: (
          message: {
            type?: string; target?: string; text?: string; word?: string; prev?: string; next?: string; choice?: string; model?: string; force?: boolean; fixModel?: unknown; rulesOff?: unknown; learned?: import('./learned').Learned; kind?: string; additions?: unknown;
            rule?: string; lang?: string; host?: string; keys?: unknown; selector?: string; tone?: string; userWords?: unknown; ai?: unknown; base?: string; to?: string; mode?: string; email?: string; interactive?: boolean; replies?: boolean; fresh?: boolean; ranges?: unknown[]; use?: string; dest?: { tab?: number; frame?: number };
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
    }): Promise<Array<{ contextType: string; tabId?: number }>>;
  };
  action: { onClicked: { addListener(cb: () => void): void } };
  offscreen: {
    createDocument(opts: { url: string; reasons: string[]; justification: string }): Promise<void>;
  };
  contextMenus: {
    create(o: { id: string; title: string; contexts: string[]; parentId?: string; documentUrlPatterns?: string[] }, cb?: () => void): void;
    removeAll(): Promise<void>;
    onClicked: { addListener(cb: (info: CtxInfo, tab?: { id?: number }) => void): void };
  };
  tabs: {
    create(o: { url: string }): Promise<{ id?: number }>;
    getCurrent?(): Promise<{ id?: number } | undefined>;
    update?(tabId: number, o: { active?: boolean }): Promise<unknown>;
    remove?(tabId: number): Promise<void>;
    sendMessage(tabId: number, message: unknown, options?: { frameId?: number }): Promise<unknown>;
  };
  identity: {
    getRedirectURL(path?: string): string;
    launchWebAuthFlow(o: { url: string; interactive: boolean }): Promise<string | undefined>;
  };
  alarms: {
    create(name: string, info: { delayInMinutes?: number; periodInMinutes?: number }): void;
    onAlarm: { addListener(cb: (a: { name: string }) => void): void };
  };
  i18n: { detectLanguage(text: string): Promise<{ isReliable: boolean; languages: Array<{ language: string; percentage: number }> }> };
  permissions: {
    request(p: { origins: string[] }): Promise<boolean>;
    contains?(p: { origins: string[] }): Promise<boolean>;
  };
  declarativeNetRequest?: {
    updateDynamicRules(o: { removeRuleIds?: number[]; addRules?: object[] }): Promise<void>;
    getDynamicRules?(): Promise<Array<{ id: number }>>;
    updateEnabledRulesets?(o: { enableRulesetIds?: string[]; disableRulesetIds?: string[] }): Promise<void>;
    setExtensionActionOptions?(o: { displayActionCountAsBadgeText?: boolean }): Promise<void>;
  };
  storage: {
    local: {
      get(key: string | string[] | null): Promise<Record<string, unknown>>;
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
