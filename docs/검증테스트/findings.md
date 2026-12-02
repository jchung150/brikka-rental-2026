# Staging Findings

Findings from testing `brikka-staging.vercel.app` against the latest working mockup.
Korean version: `발견사항.md` (same IDs and content).

- **IDs never change.** New items are added at the end of their section. Withdrawn items keep their ID and are struck through.
- **Prefixes:** `C` common · `S` settings & account · `B` buildings · `K` contracts · `P` billing & collections
- On-screen Korean text is quoted exactly as it appears, with an English meaning in parentheses. The screen itself stays in Korean.
- **†** = this item changes the spec. A spec change document (`명세변경`) will follow, so the spec and this list will match.
- Tested on 2026-12-01 in Chrome (macOS), window width 1512px, logged in as the super admin.

## Common

UI/UX rules that apply to **every screen** (buildings, contracts, billing, collections, …). The location is where we first saw it.

| # | Location | Action | Expected Result | Actual Result |
|---|---|---|---|---|
| C-01 | All dropdowns (first seen: building registration — `건물유형` (building type), `구분` (type), `청구일` (billing date), `납부마감일` (due date)) | Look at a dropdown | A styled dropdown component (e.g. shadcn Select) that matches the other fields and looks the same in every browser. The mockup's dropdowns have the same problem, so the mockup is not the reference here | The browser's built-in `<select>` is used. It looks unpolished, especially the down arrow |
| C-02 | All cards (first seen: building registration) | View the page | Cards stretch to the right edge of the content area (keeping the normal page margin), with gaps between cards of about 16px | Cards stop around the middle of the screen, leaving empty space on the right. Gaps between cards are about 32px |
| C-03 | Helper text for fields and cards (first seen: building registration — floors: 「본관·별관처럼 동이 여럿이면 동마다 한 줄. 동이 하나면 동 이름은 비워 둡니다」 (one row per wing; leave the wing name empty if there is only one), landlords: 「공동 소유면 임대인을 모두 넣고 지분 합계를 100%로 맞춥니다」 (for joint ownership, add every landlord so the shares total 100%)) | View the page | Helper text appears on hover over an ⓘ icon next to the field label or card title | Helper text is always shown as a line on the page |
| C-04 | Number fields such as amounts and areas (first seen: building registration — `연면적` (gross floor area), `임대가능면적` (leasable area)) | Type a number (e.g. 12345.6) | A comma every three digits (12,345.6) | No commas |
| C-05 | Buttons that remove a row or block (first seen: building registration — a row added with `+ 동 추가` (add wing), an added landlord block) | Add a row or block | Button label `삭제` (delete) | Button label `빼기` (remove) |
| C-06 | Entry pages (first seen: building registration) | Start entering data, then click another menu or the browser Back button without saving | A warning such as 「정말 떠나시겠습니까? 이대로 나가시면 저장되지 않습니다.」 (Are you sure you want to leave? Your changes will not be saved.) | The page closes without warning and the entered data is lost |
| C-07 | Bottom buttons of entry pages (first seen: building registration) | View the page | `돌아가기` (go back) · `저장` (save) | `취소` (cancel) · `저장` (save) |
| C-08 | All text (first seen: building registration) | View the page | Field labels, field text and table text 13–14px. Smaller sizes only for secondary text (captions, sub-lines) | Most text is 12.5px (labels and fields). Some text is 11.5–12px, and the ⓘ glyph is 9px |
| C-09 | Actions that are hard to undo (all screens — e.g. deleting a building, stopping operation in building detail) | Click a button such as delete or stop operation | A confirmation dialog before the action runs. The mockup leaves out pop-ups on purpose, so this is not shown there | The action runs immediately with no confirmation |
| C-10 | After saving (first seen: building registration) | Save successfully | A short success notification (toast), e.g. 「저장했습니다」 (Saved) | No notification. Only the page changes |
| C-11 | While waiting for the server (first seen: saving a building, opening pages) | Save, or open a page | A loading indicator while waiting | No loading indicator. Only the save button text changes to `저장 중…` (saving…) |
| C-12 | Bottom buttons of long entry pages (first seen: building registration, page height 2,714px ≈ 3.4 screens) | Scroll through the form | A sticky action bar at the bottom of the screen, always visible: `돌아가기` (go back) · `저장` (save) (labels per C-07) | The buttons appear only at the very end of the page. Users must scroll to the bottom to save |
| C-13 | Card titles (first seen: building registration — `기본 정보` (basic info), `건물 제원` (building specs), `임대인 정보` (landlord info), …) | Scroll through the page | Card titles clearly larger than field labels (about 15–16px, bold), so each section is easy to find while scrolling | Card titles are 13px bold, almost the same as field labels (12.5px). Only the weight differs |
| C-14 | Validation errors on save (first seen: building registration) | Save with required fields empty | Each field with a problem gets a red border and a short message right below it. The page scrolls to the first one. A summary at the top is fine as an extra | The page jumps to the top and shows one red box: 「빠진 항목: 건물 별칭 · 건물유형 · 건물주소 · …」 (missing items: building alias · building type · building address · …). The fields themselves are not marked, so the user has to find each one in a 3-screen-long form |
| C-15 | ⓘ icons (first seen: building registration — `건물 별칭` (building alias), `냉난방 방식` (heating/cooling type)) | Look at and hover over the icon | Icon contrast at least 3:1 and a hover/click area at least 24×24px (WCAG). More ⓘ icons will be added per C-03 | The ⓘ glyph is 9px with contrast 2.54:1, and the hover area is 13×13px |
| C-16 | Date fields (first seen: building registration — `건축일` (completion date), `사용승인일` (use approval date)) | Click a date field | A date picker that matches the other fields (e.g. shadcn Date Picker), looking the same in every browser | The browser's built-in date field, shown as 「연도. 월. 일.」 (year. month. day.). It looks different per browser and doesn't match the other fields |
| C-17 | Field widths (first seen: building registration) | View the page | Field width matches the expected length of its content, using the three fixed sizes in **Field width standard** below. Same kind of field = same width on every screen | Widths don't follow content: date fields are 732px wide, while area fields are 120px |
| C-18 | Field labels (first seen: building registration — from `건물 제원` (building specs) down) | Click a field label | Each label is linked to its field (`<label for>` or `aria-label`), so clicking the label focuses the field and screen readers read the label. This already works in `기본 정보` (basic info) | Works only in `기본 정보` (7 fields). From `건물 제원` down, 34 of 41 fields have no linked label; clicking the label does nothing |

### Field width standard (for C-17)

Three sizes only. Dropdowns follow the same sizes as text fields. Cards may stretch to the screen edge (C-02), but **fields keep these widths and don't stretch with the card.** On narrow screens a field may shrink to the card width.

| Size | Width (guide) | What goes in it | Examples on the building registration screen |
|---|---|---|---|
| **Short** | about 160px | Dates, amounts, areas, %, counts, day/month pickers | `건축일` (completion date), `사용승인일` (use approval date), `연면적` (gross floor area), `임대가능면적` (leasable area), floors above/below ground, parking counts, `보유지분` (ownership share), `채권최고금액` (maximum secured amount), `실제채권금액` (actual secured amount), `청구일` (billing date), `납부마감일` (due date) |
| **Medium** | about 320px | Codes and numbers with a fixed format, short names, short choices | `건물 별칭` (building alias), `건물유형` (building type), `동 이름` (wing name), `사업자등록번호` (business registration number), `종사업장번호` (sub-business number), `사업자 구분` (business type), `연락처` (phone), `은행` (bank), `지점` (branch), `계좌번호` (account number), `예금주` (account holder), `대표자명` (representative) |
| **Long** | about 640px (max) | Free text that can be long | `건물명` (building name), `건물주소` (building address), `지번 주소` (lot-number address), `이름 · 상호` (name / company name), `상호` (company name), `이메일` (email) |

- A unit (`㎡`, `원` (won), `%`) sits right after its field.
- Fields on one row (e.g. `은행` · `계좌번호` · `예금주`) each keep their own size.
- A button attached to a field (e.g. `중복 조회` (check duplicate)) sits right after the field and doesn't shorten it.

## Settings & Account

| # | Location | Action | Expected Result | Actual Result |
|---|---|---|---|---|
| S-01 | Account display at the bottom of the left menu | Log in as the super admin | Role `슈퍼관리자` (super admin) | Role `시스템 운영자` (system operator). The user list in `사용자 관리` (user management) shows `슈퍼관리자` |

## Buildings — Registration (`새로운 건물 등록`, new building)

| # | Location | Action | Expected Result | Actual Result |
|---|---|---|---|---|
| B-01 † | `기본 정보` (basic info) → `건물주소` (building address) | Enter the road address | A `주소 찾기` (find address) button opens the Kakao postcode service. Choosing an address fills in the road address, and only the detailed address is typed by hand | A single plain text field for the road address |
| B-02 † | `임대인 정보` (landlord info) → `구분` (type) | Open the dropdown | Label `사업자 구분` (business type), with two options: `개인사업자` (sole proprietor) · `법인사업자` (corporation) | Label `구분`, with three options: `개인` (individual) · `법인` (corporation) · `개인사업자` (sole proprietor). `개인` and `개인사업자` are effectively the same |
| B-03 † | `임대인 정보` → `사업자 구분` (business type), `이메일` (email), `연락처` (phone) | Leave them empty and save | All three are required (*), and saving is blocked if any is empty. The email is needed to issue tax invoices and send month-end reports | All three are optional, and the building saves with them empty |
| B-04 | `임대인 정보` → an added landlord block | Click `+ 임대인 추가` (add landlord) | The `삭제` (delete) button (label per C-05) sits at the top inside the block | The button sits at the bottom of the block, next to `보유지분` (ownership share) |
| B-05 | `임대인 정보` → `사업자등록번호` (business registration number) | Click `중복 조회` (check duplicate) | The result appears in a pop-up: 「등록되지 않은 번호입니다. 새 임대인으로 등록합니다」 (Not registered yet; a new landlord will be created) or 「등록된 임대인입니다 …」 (Existing landlord …) | The result appears as text below the field |
| B-06 | `임대인 정보` → share total | Save while the shares don't add up to 100% | No share total inside the card. On save, a warning pop-up appears if the total isn't 100%. (The total spans several fields, so it uses a pop-up instead of the per-field message in C-14) | `지분 합계 N%` (share total N%) is always shown inside the card (red when wrong), and on save the error appears as text at the top of the page |
| B-08 | `청구 정보` (billing info) → `청구일` (billing date), `납부마감일` (due date) | Look at the two dropdowns on each row before opening them | Each dropdown shows what it picks (e.g. month: `전월` (previous month) / `당월` (current month), and day), as a placeholder or a small label | Both dropdowns only show `선택` (select). You have to open them to know which is the month and which is the day |

## Buildings — Detail, Summary Tab (`건물 상세 → 요약`, building detail → summary)

| # | Location | Action | Expected Result | Actual Result |
|---|---|---|---|---|
| B-07 | `기본 정보` (basic info) card | Upload a building photo | A photo area with `사진 올리기` (upload photo), plus replace and delete | There is no way to upload a photo |
