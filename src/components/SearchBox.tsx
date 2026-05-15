import type * as React from "react";
import * as Utilities from "@common/utilities";
import Input from "@components/Input";

import styles from "./SearchBox.module.css";

type SearchBoxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  className?: string;
  isBlink?: boolean;
  label?: string;
};

function SearchBox({
  autoComplete = "off",
  className,
  id = "site-search",
  isBlink = false,
  label,
  name = "q",
  placeholder = "SEARCH...",
  ...inputProps
}: SearchBoxProps) {
  return (
    <form className={Utilities.classNames(styles.root, className)} role="search">
      <Input
        autoComplete={autoComplete}
        id={id}
        isBlink={isBlink}
        label={label}
        name={name}
        placeholder={placeholder}
        type="search"
        {...inputProps}
      />
    </form>
  );
}

export default SearchBox;
