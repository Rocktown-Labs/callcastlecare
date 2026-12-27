/* @jsxImportSource react */
import {
  Body,
  Button,
  Container,
  Head,
  Heading as EmailHeading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
  pixelBasedPreset,
} from "@react-email/components";
import React from "react";
import type { ReactNode } from "react";

import { emailTheme } from "../theme";

// Classic JSX (tsx) needs the React binding; this keeps it used when
// the automatic runtime type-checks this source in other packages.
const ReactRuntime = React;
export { ReactRuntime };

const getAssetUrl = (input: {
  previewPathname: string;
  productionPathname: string;
}) => {
  const productionBaseUrl =
    process.env.EMAIL_ASSET_BASE_URL ?? emailTheme.assetBaseUrl;

  return process.env.NODE_ENV === "production"
    ? `${productionBaseUrl}${input.productionPathname}`
    : input.previewPathname;
};

const logoUrl = getAssetUrl({
  previewPathname: "/static/logo-square-192.png",
  productionPathname: "/callcastlecare/brand/logo-square-192.png",
});

interface EmailShellProps {
  children: ReactNode;
  preview: string;
  title: string;
}

export const EmailShell = ({ children, preview, title }: EmailShellProps) => (
  <Html dir="ltr" lang="en">
    <Tailwind
      config={{
        presets: [pixelBasedPreset],
        theme: {
          extend: {
            colors: emailTheme.colors,
          },
        },
      }}
    >
      <Head />
      <Body className="m-0 bg-canvas font-sans text-ink">
        <Preview>{preview}</Preview>
        <Section className="bg-canvas px-4 py-8" dir="ltr" lang="en">
          <Container className="mx-auto max-w-[600px] rounded border border-solid border-border bg-panel">
            <Section className="rounded-t bg-navy px-7 pt-7 pb-8">
              <Img
                alt="CastleCare"
                className="block"
                height="48"
                src={logoUrl}
                width="48"
              />
              <Text className="m-0 mt-6 text-[12px] font-bold uppercase tracking-[0.12em] text-accent">
                Fast & Affordable Home Services
              </Text>
              <EmailHeading
                as="h1"
                className="m-0 mt-3 text-[28px] font-bold leading-[1.2] text-white"
              >
                {title}
              </EmailHeading>
            </Section>
            {children}
            <Hr className="mx-7 my-0 border-border border-solid" />
            <Section className="bg-navy px-7 py-6">
              <Img
                alt="CastleCare"
                className="block"
                height="32"
                src={logoUrl}
                width="32"
              />
              <Text className="m-0 mt-4 text-[12px] leading-[1.6] text-footerText">
                CastleCare will never email you asking to disclose or verify
                your password, credit card, or banking account number. If you
                receive a suspicious email with a link to update your account
                information, do not click the link. For help and support, visit
                the{" "}
                <Link
                  className="font-semibold text-accent underline"
                  href={emailTheme.supportUrl}
                >
                  CastleCare Support Center
                </Link>
                .
              </Text>
            </Section>
          </Container>
        </Section>
      </Body>
    </Tailwind>
  </Html>
);

interface PrimaryButtonProps {
  children: ReactNode;
  href: string;
}

export const PrimaryButton = ({ children, href }: PrimaryButtonProps) => (
  <Button
    className="box-border rounded-full bg-accent px-5 py-3 text-center text-[14px] font-bold text-ink no-underline"
    href={href}
    style={{ borderRadius: "9999px" }}
  >
    {children}
  </Button>
);

interface InfoRowProps {
  label: string;
  value: ReactNode;
}

export const InfoRow = ({ label, value }: InfoRowProps) => (
  <Section className="border-none border-t border-solid border-border py-3">
    <Text className="m-0 text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
      {label}
    </Text>
    <Text className="m-0 mt-1 text-[15px] leading-[1.5] text-ink">{value}</Text>
  </Section>
);
