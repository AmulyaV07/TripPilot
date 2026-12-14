// Provides image frontend utilities.
// Preserves the existing fill-image presentation without Next Image.
export default function Image({ fill, priority, sizes, style, ...props }) {
  const fillStyle = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }
    : {};
  return (
    <img
      loading={priority ? "eager" : "lazy"}
      sizes={sizes}
      style={{ ...fillStyle, ...style }}
      {...props}
    />
  );
}
