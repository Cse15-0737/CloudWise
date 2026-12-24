import "./globals.css";
import CloudWiseShell from "./components/CloudWiseShell";

export const metadata = {
  title: "CloudWise | Cloud Infrastructure Overview",
  description:
    "A structured workspace for cloud service-model and cost planning.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <CloudWiseShell>{children}</CloudWiseShell>
      </body>
    </html>
  );
}
