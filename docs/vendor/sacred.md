# Sacred Vendor Notes

Upstream: https://github.com/internet-development/www-sacred

Current upstream commit: `87b38afaf36cd627694da1f4fcd09a09818643b7`

The full upstream repository is tracked as a Git submodule at `vendor/www-sacred`.
Runtime code uses the curated copy under `src/components/sacred` plus the wrapper
exports in `src/components/ui`.

Upgrade flow:

```sh
git submodule update --remote vendor/www-sacred
git -C vendor/www-sacred log --oneline 87b38af..HEAD
git -C vendor/www-sacred diff 87b38af..HEAD -- components global.css global-fonts.css common modules
```

Port only the component/style changes we need into `src/components/sacred`, then
update the commit recorded above.
