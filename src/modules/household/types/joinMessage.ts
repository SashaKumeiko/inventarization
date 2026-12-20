/** Повідомлення під формою: помилка — з `role="alert"`, успіх — з `role="status"`. */
export interface JoinMessage {
  text: string;
  isError: boolean;
}
