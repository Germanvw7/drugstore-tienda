import CheckoutForm from "@/components/CheckoutForm";
import { getDeliverySettings } from "@/lib/delivery";

export default async function CheckoutPage() {
  return <CheckoutForm delivery={await getDeliverySettings()} />;
}
