import HomeClient from "@/components/HomeClient";
import { getAllShops } from "@/lib/shops";

export default function Page() {
  const shops = getAllShops();
  return <HomeClient shops={shops} />;
}
