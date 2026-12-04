import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.101.1";
import { clip, itemsToMetadata, parseCart, priceCart, type RequestedItem } from "../_shared/checkout.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY");
    if (!STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not configured");
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
    });

    const {
      items,
      customer_name,
      customer_email,
      customer_phone,
      shipping_address,
      shipping_city,
      shipping_postal_code,
      shipping_province,
      notes,
      success_url,
      cancel_url,
    } = await req.json();

    if (!customer_name || !customer_email || !shipping_address || !shipping_city || !shipping_postal_code) {
      return new Response(
        JSON.stringify({ error: "Missing required customer or shipping fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const badRequest = (message: string) =>
      new Response(JSON.stringify({ error: message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    let cart: RequestedItem[];
    try {
      cart = parseCart(items);
    } catch (e) {
      return badRequest((e as Error).message);
    }

    // Los precios salen siempre de la base de datos, nunca del navegador
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, price")
      .eq("active", true)
      .in("id", cart.map((i) => i.product_id));
    if (productsError) throw new Error(productsError.message);

    let priced: ReturnType<typeof priceCart>;
    try {
      priced = priceCart(cart, products ?? []);
    } catch (e) {
      return badRequest((e as Error).message);
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card", "bizum"],
      mode: "payment",
      customer_email,
      line_items: priced.map((item) => ({
        price_data: {
          currency: "eur",
          product_data: { name: item.name },
          unit_amount: item.unit_amount,
        },
        quantity: item.quantity,
      })),
      metadata: {
        ...itemsToMetadata(priced),
        customer_name: clip(customer_name),
        customer_email: clip(customer_email),
        customer_phone: clip(customer_phone),
        shipping_address: clip(shipping_address),
        shipping_city: clip(shipping_city),
        shipping_postal_code: clip(shipping_postal_code),
        shipping_province: clip(shipping_province),
        notes: clip(notes),
      },
      success_url: success_url || "https://example.com/success",
      cancel_url: cancel_url || "https://example.com/cancel",
    });

    return new Response(
      JSON.stringify({ url: session.url, session_id: session.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
