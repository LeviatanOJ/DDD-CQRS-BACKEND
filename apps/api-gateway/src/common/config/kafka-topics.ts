export const KafkaTopics = {
  CMD_CREATE: process.env.TOPIC_CMD_CREATE!,
  CMD_UPDATE: process.env.TOPIC_CMD_UPDATE!,
  CMD_DELETE: process.env.TOPIC_CMD_DELETE!,
  QRY_GETBYID: process.env.TOPIC_QRY_GETBYID!,
  QRY_GETALL: process.env.TOPIC_QRY_GETALL!,
  REPLY_TOPIC: process.env.REPLY_TOPIC!,
  REPLY_PARTITION: Number(process.env.REPLY_PARTITION ?? 0),
  REQUEST_TIMEOUT_MS: Number(process.env.REQUEST_TIMEOUT_MS ?? 8000),
  QUERY_REQUEST_TIMEOUT_MS: Number(
    process.env.QUERY_REQUEST_TIMEOUT_MS ?? 5000,
  ),
};
