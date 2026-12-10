import { redirect } from "next/navigation";

export const metadata = {
  title: "Your next 90 days | Home Memory",
};

export default function ResultsPage() {
  redirect("/home");
}
