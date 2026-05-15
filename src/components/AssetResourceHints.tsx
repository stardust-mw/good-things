"use client";

import ReactDOM from "react-dom";

function AssetResourceHints() {
  ReactDOM.preconnect("https://prod-files-secure.s3.us-west-2.amazonaws.com");
  ReactDOM.prefetchDNS("https://prod-files-secure.s3.us-west-2.amazonaws.com");
  ReactDOM.preconnect("https://www.notion.so");
  ReactDOM.prefetchDNS("https://www.notion.so");

  return null;
}

export default AssetResourceHints;
