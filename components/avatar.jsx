
import { useEffect, useState } from "react";

export default function Avatar({
  src,
  alt = "User profile",
  className = "",
}) {
  const [imageSrc, setImageSrc] = useState(src || "/Light.png");

  useEffect(() => {
    setImageSrc(src || "/Light.png");
  }, [src]);

  const handleError = () => {
    if (imageSrc !== "/Light.png") {
      setImageSrc("/Light.png");
    }
  };

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      onError={handleError}
    />
  );
}
