// Provides Next-style href links through React Router.
import { Link as RouterLink } from "react-router-dom";

export function Link({ href, ...props }) {
  if (/^(https?:|mailto:|tel:)/.test(href ?? "")) {
    return <a href={href} {...props} />;
  }
  return <RouterLink to={href ?? "/"} {...props} />;
}

export default Link;
