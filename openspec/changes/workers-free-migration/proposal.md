# Workers Free migration

Serve the existing English and Chinese App Router site and its contact API on the tiai-website Worker. Use https://texasaiinstitute.org for public URLs and institutional email references. Keep the domain migration independent of DNS.

## Acceptance

- Check vinext against the application and verify the production build in workerd. Consider OpenNext if that integration cannot preserve behavior.
- Exercise both locales, every page family, localized errors, discovery endpoints, blog bodies, client assets and contact validation and delivery.
- Keep runtime credentials out of Git and browser assets. Avoid provisioning billable services. Compare the output to published Free limits and document which limits require live metrics.
- Document reproducible dashboard commands, bindings and cutover prerequisites. Publish the verified revision to main.
