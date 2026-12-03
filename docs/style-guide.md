# Trip Planner — Style Guide

> **When:** Week 2, alongside the Spec · **Owner:** Delivery Lead (whole team approves) · **Done when:** every item in the SVC Self-Check at the end is true.
>
> **Version:** 1.0
>
> **Approved on:** 11/4/26 **by:** Delivery Lead KL · Product Owner MiM · Architecture Lead MR
>
> **Filled-in Example:** `docs/examples/style-guide-example.md`

The Style Guide tells every screen — and every AI agent — exactly how the product looks and sounds, so nobody has to guess. It targets **WCAG 2.2 AA** accessibility.

---

## 1. Brand & Voice

- **Brand principles:** Simple, calm design with minimal distractions. User focus should be on trip itinerary cards. Users should be able to immediately view their created trips upon login.
- **Tone:** Friendly, cool, adventurous. 
- **Button example:** "Create New Trip" rather than "Add New" or a plus sign icon. 
- **Error example:** "Log in to create a new trip itinerary."
- **Logo:** No logo, use "Trip Planner" as application name for now. 

---

## 2. Colors

*3–7 colors. Check each one against the background with the [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) and record the ratio. Targets: at least 4.5:1 for normal text; 3:1 for large text (24px, or about 19px bold) and for borders of buttons and form fields.*

| Name | Hex | Use | Contrast vs. background |
|------|-----|-----|-------------------------|
| Primary | #161727 | Primary brand color. Navigation bar, headers, footer, main backgrounds | 16:1 ✅ (w/white text: 17.7:1 ✅) (w/accent text: 10.1:1 ✅) |
| Secondary | #474C80 | Secondary brand color. Buttons, links, active states, accents | 7.3:1 ✅ (w/white text: 8:1 ✅) |
| Accent | #A8C8DC | Icons, highlights, secondary accents | Only for use on primary background: 10.1:1 ✅ |
| Neutral Accent | #B5BCC1 | Borders, dividers, disabled states | 1.7:1 (only for accents and not text, ok ✅) |
| Surface Elements/Inverse Text | #FFFFFF | Cards, modals, text on dark backgrounds | 1.1:1 (against background only for surface elements like cards and modals, ok ✅) (as text on primary background: 17.7:1 ✅) (as text on secondary background: 8:1 ✅) |
| Text | #000000 | Body text, headings, labels | 19:1 ✅ |
| Background | #F5F3F5 | Main page background, content section of page | - |
| Error | #800808 | Error messages | 9.7:1 ✅ |

---

## 3. Type & Spacing

*No more than 2 font families, and one spacing scale built from a base unit — nothing in between.*

| Role | Font | Size | Weight |
|------|------|------|--------|
| Heading 1 | Arial/Sans serif | 48px | Bold |
| Heading 2/Subheading | Arial/Sans serif | 32px | Regular |
| Main Text | Arial/Sans serif | 24px | Regular |
| Body Text/Notes | Arial/Sans serif | 16px | Regular |

- **Spacing scale:** 8 / 16 / 24 / 32 / 48px, from an 8px base unit.
- **Max content width:** 1200px. View "My Trips" page as a grid on wide/desktop screens, and as a single column on mobile. 

---

## 4. Components

*The reusable pieces every screen uses. Include how each one looks on hover, keyboard focus, and when disabled or showing an error — an AI agent will guess these if you don't say. Every button, link, and field must be reachable with the keyboard and show a visible focus outline.*

| Component | Rules |
|-----------|-------|
| Button (primary) | Secondary background with white text, 10px corner radius, 15px padding. On hover: primary background, white text. Disabled state: 50% opacity. Keyboard focus: 2px accent color outline. |
| Button (secondary) | White background, primary border and text. 10px corner radius and 2px border width. On hover: main page background color for button background Disabled state: 50% opacity border and text. Keyboard focus: 2px accent color outline. |
| Card | Surface Elements/Inverse Text background, neutral accent color border. 10px corner radius, 1px border width. (For trip card only: On hover: primary color border). For each day of trip on itinerary, trips on "My Trips" page, and forms. |
| Form field | Surface Elements/Inverse Text background, black text, neutral accent color border. 10px corner radius and 1px border width. On click/keyboard focus: 2px accent color border. Error: error color border and error message. Disabled state: main page background color for input field. |
| Dropdown Menu | Sort/filter dropdown menus appear on right side of the page. Surface Elements/Inverse Text background, black text, neutral accent color border. 10px corner radius and 1px border width. On click/keyboard focus: 2px accent color border. On hover dropdown options: secondary color highlight with white text. Error: error color border and error message. Disabled state: main page background color for input field. |
| Links | Secondary color, underlined. On hover: primary color. Disabled: 50% opacity. For use on lighter backgrounds only (not with primary brand color). Keyboard focus: 2px accent color outline. |
| Navigation/Header | Primary background, white links. App title on upper left side. Navigation links across bottom of header. Active navigation link: accent color. Navigation links on hover: Neutral accent color. Indclude links for My Trips (on left side), My Account (on right side), and Log Out (on right side) for logged in users. Include only Log In link for logged out users. Keyboard focus for navigation links: 2px accent color outline.|

---

## SVC Self-Check

- [x] **Simple** — 3–7 colors, no more than 2 font families, one spacing scale.
- [x] **Valuable** — every rule would change how a screen gets built; the brand principles actually rule things out.
- [x] **Complete** — every section is filled or marked "N/A because…"; every color meets its contrast target; components include hover, focus, disabled, and error states; the whole team has approved it.
