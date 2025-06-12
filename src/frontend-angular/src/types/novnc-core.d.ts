declare module 'novnc-core' {
  interface RFBOptions {
    credentials?: {
      username?: string;
      password?: string;
    };
    wsProtocols?: string | string[];
    shared?: boolean;
  }

  export default class RFB {
    constructor(
      target: HTMLElement,
      url: string,
      options?: RFBOptions
    );

    disconnect(): void;
    sendCtrlAltDel(): void;
    sendCredentials(credentials: { username?: string; password?: string }): void;
    focus(): void;
    blur(): void;

    addEventListener(
      event: 'connect' | 'disconnect' | 'credentialsrequired',
      handler: (e: Event) => void
    ): void;
  }
}
