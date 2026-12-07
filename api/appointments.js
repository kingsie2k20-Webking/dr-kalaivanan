import { createClient } from "@supabase/supabase-js";

function sendJson(res, statusCode, payload) {
  return res.status(statusCode).json(payload);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, {
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error(
        "Appointment API configuration error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing."
      );
      return sendJson(res, 500, {
        success: false,
        message: "The appointment service is temporarily unavailable.",
      });
    }

    const body = req.body || {};
    const {
      patient_name,
      phone,
      email,
      treatment,
      preferred_date,
      preferred_time,
      message,
    } = body;

    if (
      typeof patient_name !== "string" ||
      !patient_name.trim() ||
      typeof phone !== "string" ||
      typeof treatment !== "string" ||
      !treatment.trim() ||
      typeof preferred_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preferred_date) ||
      typeof preferred_time !== "string" ||
      !preferred_time.trim()
    ) {
      return sendJson(res, 400, {
        success: false,
        message: "Please complete all required appointment fields.",
      });
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (!/^\d{10}$/.test(cleanPhone)) {
      return sendJson(res, 400, {
        success: false,
        message: "Please enter a valid 10-digit mobile number.",
      });
    }

    const cleanName = patient_name.trim();
    const cleanTreatment = treatment.trim();
    const cleanEmail =
      typeof email === "string" && email.trim()
        ? email.trim().toLowerCase()
        : null;
    const cleanMessage =
      typeof message === "string" && message.trim()
        ? message.trim()
        : null;
    const cleanTime = preferred_time.trim();

    if (cleanName.length > 120 || cleanTreatment.length > 200) {
      return sendJson(res, 400, {
        success: false,
        message: "Some appointment details are too long.",
      });
    }

    if (cleanEmail && (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) {
      return sendJson(res, 400, {
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (cleanMessage && cleanMessage.length > 2000) {
      return sendJson(res, 400, {
        success: false,
        message: "The additional message is too long.",
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Save the appointment first. A Telegram failure must not discard a booking.
    const { error: insertError } = await supabase
      .from("appointments")
      .insert({
        patient_name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        reason_for_visit: cleanTreatment,
        appointment_date: preferred_date,
        appointment_time: cleanTime,
        message: cleanMessage,
      });

    if (insertError) {
      console.error("Supabase appointment insert failed:", insertError.message);
      return sendJson(res, 500, {
        success: false,
        message: "We could not save your appointment. Please try again or contact the clinic.",
      });
    }

    // Send the notification only from the server; never expose the bot token to Vite.
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.DOCTOR_TELEGRAM_CHAT_ID;
    let telegramStatus = "not_configured";

    if (!botToken || !chatId) {
      console.error(
        "Telegram notification configuration is missing: TELEGRAM_BOT_TOKEN or DOCTOR_TELEGRAM_CHAT_ID."
      );
    } else {
      const telegramText =
        "🔔 NEW APPOINTMENT ALERT\n\n" +
        `📅 Date: ${preferred_date}\n` +
        `⏰ Time: ${cleanTime}\n` +
        `👤 Patient Name: ${cleanName}\n` +
        `📞 Phone: ${cleanPhone}\n` +
        `🩺 Reason for Visit: ${cleanTreatment}\n` +
        `📧 Email: ${cleanEmail || "Not provided"}\n` +
        `📝 Notes: ${cleanMessage || "None"}`;

      try {
        const telegramResponse = await fetch(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: telegramText,
            }),
            signal: AbortSignal.timeout(10000),
          }
        );

        const telegramResult = await telegramResponse.json();

        if (telegramResponse.ok && telegramResult.ok === true) {
          telegramStatus = "sent";
          console.info("Telegram appointment notification delivered.");
        } else {
          telegramStatus = "failed";
          console.error(
            "Telegram API rejected the notification:",
            telegramResult.description || `HTTP ${telegramResponse.status}`
          );
        }
      } catch (telegramError) {
        telegramStatus = "failed";
        console.error(
          "Telegram notification request failed:",
          telegramError.message
        );
      }
    }

    return sendJson(res, 201, {
      success: true,
      message: "Appointment submitted successfully.",
      telegramStatus,
    });
  } catch (error) {
    console.error("Unexpected appointment API error:", error.message);
    return sendJson(res, 500, {
      success: false,
      message: "An unexpected error occurred. Please contact the clinic.",
    });
  }
}
