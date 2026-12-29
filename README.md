# Game ON hai — Live Leaderboard

A MERN-style live sales leaderboard. The React UI is ready with dummy names. Once Google Sheets is connected, names, XFERS, and SALES refresh on the board every **5 seconds**.

## Run locally

```bash
npm run install:all
npm run dev
```

- Frontend: http://localhost:5173 (Vite may use 5174/5175 if that port is busy)
- API: http://localhost:5050/api/leaderboard

The board stays on one page and scales automatically for large screens. Use the **Full screen** button, or press `F`. Use `+` / `-` to zoom, and `0` to reset.

Until Sheets is configured, the API serves the dummy board from the reference design.

## Connect Google Sheets

1. Create a Google Sheet and import `google-sheet-template.csv`, or paste the same columns.
2. Name the tab `Leaderboard`.
3. Keep this header row:

   `Faction | Team | Lead | Member | Xfers | Sales`

   Put every person, including the team lead, in the `Member` column with their own XFERS and SALES.

4. Share the sheet as **Anyone with the link can view**.
5. Copy `server/.env.example` to `server/.env` and paste the sheet link:

```env
GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit
GOOGLE_SHEET_RANGE=Leaderboard!A:F
```

An API key is optional. If `GOOGLE_SHEETS_API_KEY` is set, the server uses the Google Sheets API. If it is blank, the server reads the shared sheet directly.

6. Restart the server. The board switches from dummy data to live sheet data automatically.

Edit any name, XFERS, or SALES value in the sheet. The frontend picks up the change within 5 seconds and highlights the updated numbers.
