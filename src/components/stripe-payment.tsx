import { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ArrowRight, Lock } from "lucide-react";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || "pk_test_placeholder");

interface StripePaymentProps {
  amount: number;
  bookingId: number;
  onSuccess: (paymentId: number) => void;
}

function CheckoutForm({ amount, bookingId, onSuccess }: StripePaymentProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) return;

    setLoading(true);

    try {
      // 1. Create PaymentIntent in backend
      const payment = await api.createPayment(bookingId, amount);
      
      if (!payment.clientSecret) {
        throw new Error("Failed to initialize payment gateway");
      }

      // 2. Confirm payment with Stripe
      const result = await stripe.confirmCardPayment(payment.clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement)!,
        },
      });

      if (result.error) {
        toast.error(result.error.message || "Payment failed");
      } else {
        if (result.paymentIntent.status === "succeeded") {
          toast.success("Payment successful!");
          onSuccess(payment.paymentId);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-4 rounded-xl border border-border bg-muted/30">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: "#424770",
                "::placeholder": {
                  color: "#aab7c4",
                },
              },
              invalid: {
                color: "#9e2146",
              },
            },
          }}
        />
      </div>
      
      <Button 
        type="submit" 
        disabled={!stripe || loading} 
        className="w-full h-14 text-lg bg-gradient-amber text-primary hover:scale-[1.01] transition-transform font-bold"
      >
        {loading ? "Processing..." : `Pay ₹${amount.toLocaleString()} Now`}
        {!loading && <ArrowRight className="ml-2 w-5 h-5" />}
      </Button>
      
      <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1.5">
        <Lock className="w-3 h-3" /> Secure SSL Encrypted Payment
      </p>
    </form>
  );
}

export function StripePayment(props: StripePaymentProps) {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm {...props} />
    </Elements>
  );
}
