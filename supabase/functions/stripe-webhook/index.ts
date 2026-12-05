import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.101.1";
import { sendEmail, buildAdminOrderHtml, buildCustomerOrderHtml, buildDonationHtml, type OrderLineItem } from "../_shared/email.ts";
import { itemsFromMetadata, uuidFrom } from "../_shared/checkout.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status,
    });

  try {
    const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY");
    if (!STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY not configured");

    const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!STRIPE_WEBHOOK_SECRET) {
      console.error("STRIPE_WEBHOOK_SECRET not configured");
      return reply(500, { error: "Webhook not configured" });
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: "2023-10-16" });

    const body = await req.text();
    const sig = req.headers.get("stripe-signature");
    if (!sig) return reply(400, { error: "Missing signature" });

    // Lanza una excepción (respuesta 400) si la firma no es válida
    const event = await stripe.webhooks.constructEventAsync(body, sig, STRIPE_WEBHOOK_SECRET);

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status !== "paid") return reply(200, { received: true });

      const meta: Record<string, string> = { ...(session.metadata || {}) };
      const totalAmount = (session.amount_total ?? 0) / 100;
      const today = new Date().toISOString().split("T")[0];

      const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
      const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

      // Un error de base de datos devuelve 500 para que Stripe reintente.
      // 23505 = ya existe: el aviso es un reintento.
      const insertOnce = async (table: string, row: Record<string, unknown>) => {
        const { error } = await supabase.from(table).insert(row);
        if (error && error.code !== "23505") {
          throw new Error(`Error inserting into ${table}: ${error.message}`);
        }
        return !error;
      };

      const recordId = await uuidFrom(session.id);

      // Handle donation payments
      if (meta.payment_type === "donation") {
        const isNewDonation = await insertOnce("donations", {
          id: recordId,
          amount: totalAmount,
          date: today,
          donor_name: meta.show_name === "true" ? meta.donor_name : "Anónimo",
          description: "Donativo online vía Stripe",
        });
        // Datos fiscales en tabla aparte: donations es de lectura pública.
        if (meta.nif) {
          await insertOnce("donation_certificates", {
            donation_id: recordId,
            full_name: meta.donor_name,
            email: meta.donor_email,
            nif: meta.nif,
            address: meta.address,
            postal_code: meta.postal_code,
            city: meta.city,
          });
        }
        // Solo la primera vez; un fallo de correo no debe provocar reintentos.
        if (isNewDonation && meta.donor_email) {
          try {
            await sendEmail({
              to: [meta.donor_email],
              subject: "Gracias por tu donativo al Retablo de Ircio",
              html: buildDonationHtml({
                donor_name: meta.donor_name,
                amount: totalAmount,
                date: today,
                certificate_requested: Boolean(meta.nif),
              }),
            });
          } catch (emailErr) {
            console.error("Donation confirmation email failed (non-fatal):", emailErr);
          }
        }
        return reply(200, { received: true });
      }

      const lines = itemsFromMetadata(meta);
      if (!lines.length || !meta.customer_name || !meta.customer_email || !meta.shipping_address || !meta.shipping_city || !meta.shipping_postal_code) {
        console.error("Missing required metadata for session:", session.id);
        return reply(400, { error: "Missing required order metadata" });
      }

      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name")
        .in("id", lines.map((l) => l.product_id));
      if (productsError) throw new Error(productsError.message);

      const names = new Map((products ?? []).map((p) => [p.id, p.name]));
      const items: (OrderLineItem & { product_id: string })[] = lines.map((l) => ({
        product_id: l.product_id,
        product_name: names.get(l.product_id) ?? "Producto retirado",
        product_price: l.unit_amount / 100,
        quantity: l.quantity,
      }));
      const productNameSummary = items.map((i) => i.product_name).join(", ");
      meta.total_amount = String(totalAmount);

      const isNewOrder = await insertOnce("orders", {
        id: recordId,
        product_id: items.length === 1 && names.has(items[0].product_id) ? items[0].product_id : null,
        product_name: productNameSummary,
        product_price: items.length === 1 ? items[0].product_price : 0,
        quantity: items.reduce((sum, i) => sum + i.quantity, 0),
        total_amount: totalAmount,
        customer_name: meta.customer_name,
        customer_email: meta.customer_email,
        customer_phone: meta.customer_phone || null,
        shipping_address: meta.shipping_address,
        shipping_city: meta.shipping_city,
        shipping_postal_code: meta.shipping_postal_code,
        shipping_province: meta.shipping_province || null,
        notes: meta.notes || null,
        status: "paid",
      });

      const { error: itemsError } = await supabase.from("order_items").upsert(
        items.map((item) => ({
          order_id: recordId,
          product_id: item.product_id,
          product_name: item.product_name,
          product_price: item.product_price,
          quantity: item.quantity,
          subtotal: item.product_price * item.quantity,
        })),
        { onConflict: "order_id,product_id", ignoreDuplicates: true },
      );
      if (itemsError) throw new Error(`Error inserting order_items: ${itemsError.message}`);

      // Insert donation entry for financial tracking
      const description = items
        .map((i) => `${i.quantity} ${i.quantity === 1 ? "ejemplar" : "ejemplares"} de "${i.product_name}"`)
        .join(", ");
      await insertOnce("donations", {
        id: recordId,
        amount: totalAmount,
        date: today,
        donor_name: null,
        description: `Venta de ${description}`,
      });

      if (!isNewOrder) return reply(200, { received: true });

      // Send emails — failures are non-fatal
      console.log("Email env check - RESEND_API_KEY:", Deno.env.get("RESEND_API_KEY") ? "SET" : "MISSING", "| FROM_EMAIL:", Deno.env.get("FROM_EMAIL") ?? "MISSING");

      try {
        const { data: settings, error: settingsError } = await supabase
          .from("shop_settings")
          .select("notification_email")
          .limit(1)
          .maybeSingle();

        if (settingsError) {
          console.error("Error fetching shop_settings:", JSON.stringify(settingsError));
        }

        const notificationEmail = settings?.notification_email;
        if (notificationEmail) {
          await sendEmail({
            to: [notificationEmail],
            subject: `Nuevo pedido PAGADO: ${productNameSummary}`,
            html: buildAdminOrderHtml(meta, items),
          });
          console.log("Admin notification email sent to:", notificationEmail);
        }
      } catch (adminEmailErr) {
        console.error("Admin notification email failed (non-fatal):", adminEmailErr);
      }

      try {
        await sendEmail({
          to: [meta.customer_email],
          subject: `Confirmación de pedido: ${productNameSummary}`,
          html: buildCustomerOrderHtml(meta, items),
        });
        console.log("Customer confirmation email sent to:", meta.customer_email);
      } catch (customerEmailErr) {
        console.error("Customer confirmation email failed (non-fatal):", customerEmailErr);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
