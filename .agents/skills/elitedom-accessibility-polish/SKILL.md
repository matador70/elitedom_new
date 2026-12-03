---
name: elitedom-accessibility-polish
description: Audit accessibility, motion, visual consistency, keyboard use, RTL and responsive behavior before shipping frontend changes.
---

# elitedom-accessibility-polish

Apply WCAG 2.2 AA as a target, not an unverified compliance claim. Use semantic elements, labels, visible focus, logical tab order, proper accessible names and useful validation messages. Verify contrast in both themes; avoid color-only signals. Ensure touch controls are comfortably sized and never clipped. Respect reduced-motion preferences; prefer purposeful short feedback over spectacle. Preserve layout stability, image dimensions and text zoom. Audit actual rendered DOM/screenshots with keyboard, automated accessibility checks where available, and manual review. Report file/line or screenshot evidence and severity. Refine existing styles before redesigning. Do not claim a detector or score proves quality.
References: https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines ; https://github.com/pbakaus/impeccable ; https://github.com/emilkowalski/skills ; https://www.w3.org/TR/WCAG22/
