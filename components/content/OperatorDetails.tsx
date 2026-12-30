// Only publish an operator and business address explicitly approved for public use.
export function OperatorDetails() {
  const name = process.env.ANSHKOSH_LEGAL_OPERATOR?.trim();
  const address = process.env.ANSHKOSH_BUSINESS_ADDRESS?.trim();
  if (name && address) return <>Anshkosh · {name} · {address}</>;
  return <>Anshkosh · Hyderabad, Telangana, India. <strong>Draft pending confirmation of the legal operator and business address.</strong></>;
}
