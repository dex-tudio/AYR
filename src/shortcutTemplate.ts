// iOS 27 shared shortcut running AYR 결제 처리 with `body AYR알림 app AYR알림 title` (Core `ReceivedMessage` splits it).
// Three triggers: Messages containing `messageFilter`, then 토스·카카오페이·NAVER alerts with 결제 in the title or in the body.
// A new card needs only a Core parser. A new alert app needs a newly shared shortcut and link.
export const shortcutTemplate = {
  url: 'https://www.icloud.com/shortcuts/bf062818b64d4dbd8674ba5ce7cb6615',
  name: 'AYR 자동 기록',
  switches: 3,
  messageFilter: '[Web발신]',
};

// Notification triggers travel inside a shared shortcut only from iOS 27.
export const supportsTemplate = (iosVersion: string | number) => parseInt(String(iosVersion), 10) >= 27;
