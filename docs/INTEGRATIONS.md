# 🔌 Third-Party Integration Architecture

This platform provides dedicated abstraction layers for transactional email engines and analytics trackers.

---

## 1. Transactional Email System (`EmailService`)

Transactional notifications (Order Confirmation, Status Update, Password Reset) are dispatched asynchronously:
- **Resend API Integration**: Directly dispatches responsive HTML emails if `RESEND_API_KEY` is present.
- **Console Fallback**: Logs structured email payloads in development environments.

---

## 2. Analytics Integration (`AnalyticsService`)

Supports standard Google Analytics 4 (GA4) e-commerce events and Meta Pixel:
- `view_item`
- `view_item_list`
- `add_to_cart`
- `begin_checkout`
- `purchase`
