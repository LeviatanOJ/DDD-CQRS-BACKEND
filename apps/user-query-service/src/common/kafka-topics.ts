export const KAFKA_TOPICS = {
  EVT: {
    CREATED: process.env.TOPIC_EVT_CREATED || 'user.event.created',
    UPDATED: process.env.TOPIC_EVT_UPDATED || 'user.event.updated',
    DELETED: process.env.TOPIC_EVT_DELETED || 'user.event.deleted',
  },
  QRY: {
    GET_ALL: process.env.TOPIC_QRY_GETALL || 'user.query.getAll',
    GET_BY_ID: process.env.TOPIC_QRY_GETBYID || 'user.query.getById',
  },
};
