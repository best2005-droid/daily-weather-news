# E2E Tests

ชุดทดสอบ Playwright (playwright-core) แบบ opaque-box สำหรับ daily-weather-news

## วิธีรัน (ทำหลังจบ Phase 5)

```cmd
cd tests\e2e
npm install
npm test
```

- ต้องมี Google Chrome/Edge ในเครื่อง และ `npm install` ที่โปรเจกต์รากเสร็จแล้ว
- `npm run test:tier1` ถึง `test:tier4` รันทีละ Tier
- เพิ่ม `-- --verify-build` เพื่อรัน lint และ build ด้วย
- รายงานผลอยู่ที่ `tests/e2e/reports/latest.json` (ไม่ถูก commit)

หมายเหตุ: เทสต์ปัจจุบันเขียนสำหรับ Phase 1-2 ต้องเพิ่ม/ปรับเคสสำหรับอากาศ ข่าว เมืองโปรด และ Bookmark ก่อนรันตอนจบ Phase 5
