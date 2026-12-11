import { WebTools } from "./open-client";

export default function OpenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <WebTools />
      {children}
    </>
  );
}
