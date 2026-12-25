import express from "express";
import { emitEvent } from "../../kafka/producer.js";

const router = express.Router();

/**
 * Accepts one feedback event. `getFields` returns the event-specific payload; the shared
 * event schema (kafka/schema.js) does the validation and answers 400 through emitEvent.
 */
function feedbackHandler(eventType, getFields = () => ({})) {
  return async (req, res) => {
    const body = req.body || {};
    try {
      const eventId = await emitEvent(
        {
          event_type: eventType,
          api_route: req.originalUrl,
          project_id: body.project_id,
          user_id: body.user_id,
          app_name: req.registeredApp.app_name,
          _raw_api_key: req.registeredApp.api_key,
          session_id: body.session_id ?? req.get("x-session-id"),
          correlation_id: body.correlation_id ?? req.get("x-correlation-id"),
          item_id: body.item_id,
          item_title: body.item_title,
          metadata: body.metadata,
          ...getFields(body),
        },
        { throwOnValidation: true },
      );
      res.status(202).json({ status: "accepted", event_id: eventId });
    } catch (err) {
      if (err.status !== 400) throw err;
      res.status(400).json({ error: err.message });
    }
  };
}

router.post("/click", feedbackHandler("click"));
router.post("/skip", feedbackHandler("skip"));
router.post(
  "/dwell",
  feedbackHandler("dwell", ({ dwell_time_ms, dwell_time_seconds }) => ({ dwell_time_ms, dwell_time_seconds })),
);
router.post(
  "/rating",
  feedbackHandler("rating", ({ rating_value }) => ({
    rating_value: rating_value == null || rating_value === "" ? null : Number(rating_value),
  })),
);

export default router;
