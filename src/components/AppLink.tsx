import React from "react";
import { Link, type LinkProps } from "react-router-dom";

export interface AppLinkProps extends Omit<LinkProps, "to"> {
  href: string;
}

export const AppLink: React.FC<AppLinkProps> = ({ href, ...rest }) => {
  return <Link to={href} {...rest} />;
};

export default AppLink;
