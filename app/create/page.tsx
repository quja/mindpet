// app/create/page.tsx
"use client";

import React from "react";
import PetCreator from "../../components/PetCreator";

export default function CreatePage() {
  return (
    <div style={{ minHeight: "80vh", padding: 24, boxSizing: "border-box" }}>
      <PetCreator />
    </div>
  );
}
