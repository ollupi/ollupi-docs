# Redaction

**Model request redaction is off by default.** New profiles, including the fresh profile used for each evaluation trial, send text without replacing sensitive values. Existing profiles keep their saved setting. The Terminal-Bench workflow filters the reports it uploads separately.

When enabled, `pkg/redact` replaces recognized values in text with placeholders before model calls and memory extraction. For example, the model may receive `<PHONE:a1b2c3d4>` in place of a phone number. If the model returns that placeholder in its answer or tool arguments, the engine restores the original number. See the [security overview](/engine/security).

[Full guide in Chinese](/zh/engine/redaction)

The full page covers:

- Why it is designed this way
- What is recognised
- HMAC placeholders
- When and where values are replaced
- The switch
- Limits and known issues
