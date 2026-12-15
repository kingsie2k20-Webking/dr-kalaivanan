
import { createClient } from "@supabase/supabase-js";

function sendJson(res, statusCode, payload) {
  return res.status(statusCode).json(payload);
}

function getIndiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime(value) {
  if (!value) return "Not specified";

  const match = String(value).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;

  let hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";

  hours = hours % 12 || 12;

  return `${hours}:${minutes} ${period}`;
}

function splitTelegramMessage(message, maxLength = 3900) {
  const lines = message.split("\n");
  const chunks = [];
  let current = "";

  for (const line of lines) {
    const next = current ? `${current}\n${line}` : line;

    if (next.length > maxLength && current) {
      chunks.push(current);
      current = line;
    } else {
      current = next;
    }
  }

  if (current) chunks.push(current);

  return chunks;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, {
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    // Verify that the request is from the configured Vercel Cron Job.
    const cronSecret = process.env.CRON_SECRET;
    const authorization = req.headers.authorization;

    if (
      !cronSecret ||
      authorization !== `Bearer ${cronSecret}`
    ) {
      return sendJson(res, 401, {
        success: false,
        message: "Unauthorized.",
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.DOCTOR_TELEGRAM_CHAT_ID;

    if (!supabaseUrl || !serviceRoleKey || !botToken || !chatId) {
      console.error("Daily summary configuration is incomplete.");

      return sendJson(res, 500, {
        success: false,
        message: "Daily summary configuration is incomplete.",
      });
    }

    const today = getIndiaDate();

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Fetch only appointments whose appointment_date is today in IST.
    const { data: appointments, error } = await supabase
      .from("appointments")
      .select(
        "patient_name, phone, email, reason_for_visit, appointment_date, appointment_time, message"
      )
      .eq("appointment_date", today)
      .order("appointment_time", { ascending: true });

    if (error) {
      console.error("Daily summary Supabase query failed:", error.message);

      return sendJson(res, 500, {
        success: false,
        message: "Could not retrieve today's appointments.",
      });
    }

    let telegramText = "";

    if (!appointments || appointments.length === 0) {
      telegramText =
        "📋 DAILY APPOINTMENT SUMMARY\n\n" +
        `📅 Date: ${today}\n` +
        "📊 Total Appointments: 0\n\n" +
        "No appointments are scheduled for today.";
    } else {
      telegramText =
        "📋 DAILY APPOINTMENT SUMMARY\n\n" +
        `📅 Date: ${today}\n` +
        `📊 Total Appointments: ${appointments.length}\n\n`;

      appointments.forEach((appointment, index) => {
        telegramText +=
          `━━━━━━━━━━━━━━\n` +
          `👤 Appointment ${index + 1}\n` +
          `Patient: ${appointment.patient_name || "Not provided"}\n` +
          `📞 Phone: ${appointment.phone || "Not provided"}\n` +
          `⏰ Time: ${formatTime(appointment.appointment_time)}\n` +
          `🩺 Treatment: ${appointment.reason_for_visit || "Not provided"}\n` +
          `📧 Email: ${appointment.email || "Not provided"}\n` +
          `📝 Notes: ${appointment.message || "None"}\n\n`;
      });
    }

    const messages = splitTelegramMessage(telegramText);

    for (const message of messages) {
      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
          }),
          signal: AbortSignal.timeout(10000),
        }
      );

      const telegramResult = await telegramResponse.json();

      if (!telegramResponse.ok || telegramResult.ok !== true) {
        console.error(
          "Daily summary Telegram delivery failed:",
          telegramResult.description || telegramResponse.status
        );

        return sendJson(res, 502, {
          success: false,
          message: "Telegram could not deliver the daily summary.",
        });
      }
    }

    console.info(`Daily summary delivered for ${today}.`);

    return sendJson(res, 200, {
      success: true,
      date: today,
      appointmentCount: appointments.length,
      message: "Daily appointment summary sent successfully.",
    });
  } catch (error) {
    console.error("Daily summary error:", error.message);

    return sendJson(res, 500, {
      success: false,
      message: "An unexpected error occurred while sending the summary.",
    });
  }
}
