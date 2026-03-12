import { useState, useEffect } from "react";
import { getComponentStyle, type ComponentStyle, buildSectionStyle, buildButtonStyle } from "@/lib/componentStyles";

export function useComponentStyle(id: string) {
  const [cs, setCs] = useState<ComponentStyle>({});

  useEffect(() => {
    setCs(getComponentStyle(id));
  }, [id]);

  return {
    style: cs,
    sectionStyle: buildSectionStyle(cs),
    buttonStyle: buildButtonStyle(cs),
  };
}
