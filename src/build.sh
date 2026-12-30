#!/bin/sh
# Joins the parts into the one file Decky loads.
cd "$(dirname "$0")"
v=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' ../package.json)
grep -q "VERSION = '$v'" main.js || { echo "main.js and package.json have different versions"; exit 1; }
{ echo "(function (DFL, React) {
  'use strict';
  const h = React.createElement;"; cat core.js page.js main.js; echo "})(DFL, SP_REACT);"; } > ../dist/index.js
node --check ../dist/index.js && ls -la ../dist/index.js
