import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { dailyReport, isDate, isMonth, kitchenReport, revenueReport, sourcesReport, toCsv } from "@/lib/reports";

// GET /api/admin/reports/csv?report=revenue&month=YYYY-MM | today&date= | sources&from=&to= | kitchen&date=
// The report's table as a CSV file (opens in Excel).
export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response("Please sign in again.", { status: 401 });
  const q = new URL(request.url).searchParams;
  const today = sriLankaToday();
  const date = isDate(q.get("date")) ? q.get("date")! : today;

  let name: string;
  let table;
  switch (q.get("report")) {
    case "revenue": {
      const month = isMonth(q.get("month")) ? q.get("month")! : today.slice(0, 7);
      table = (await revenueReport(month)).csv;
      name = `revenue-${month}`;
      break;
    }
    case "today":
      table = (await dailyReport(date)).csv;
      name = `arrivals-departures-${date}`;
      break;
    case "sources": {
      const from = q.get("from");
      const to = q.get("to");
      if (!isDate(from) || !isDate(to) || from > to) return new Response("Please choose the dates.", { status: 400 });
      table = (await sourcesReport(from, to)).csv;
      name = `booking-sources-${from}-to-${to}`;
      break;
    }
    case "kitchen":
      table = (await kitchenReport(date)).csv;
      name = `kitchen-${date}`;
      break;
    default:
      return new Response("Unknown report.", { status: 400 });
  }

  return new Response(toCsv(table), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kurunduwatta-${name}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
