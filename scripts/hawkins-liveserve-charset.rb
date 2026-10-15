# hawkins 2.0.5 — the gem behind `jekyll liveserve` — ships its own copy of
# `webrick_opts`, written before Jekyll 3.9 added charset handling. It never
# passes the `:MimeTypesCharset` key, so Jekyll 3.10's serve servlet reads
# `server.config[:MimeTypesCharset]` as nil and every request to a liveserve
# instance dies with:
#
#   NoMethodError: undefined method 'key?' for nil
#     jekyll/commands/serve/servlet.rb:191 conditionally_inject_charset
#
# Jekyll's own `serve` command is unaffected (its webrick_opts includes the
# key); only the liveserve path is broken.
#
# Loading mechanism: run_server.sh preloads this file via RUBYOPT (`ruby -r`)
# before the jekyll CLI starts — it is NOT a _plugins/ file. The github-pages
# gem, loaded by every `bundle exec jekyll` run through the Gemfile's
# :jekyll_plugins group, unconditionally overrides the site config with
# `safe: true` and a random `plugins_dir` (GitHubPages::Configuration::
# OVERRIDES), so _plugins/*.rb never load under this bundle. GitHub Pages
# itself builds in safe mode, so this file has no effect on the published
# site either way.
#
# Delete this file once hawkins supports Jekyll >= 3.9 or the project drops
# liveserve.

require "jekyll"
require "hawkins/liveserve"

module HawkinsLiveServeCharsetPatch
  def webrick_opts(opts)
    charset_map =
      if Jekyll::Commands::Serve.respond_to?(:mime_types_charset, true)
        Jekyll::Commands::Serve.send(:mime_types_charset)
      else
        {}
      end

    super.merge(:MimeTypesCharset => charset_map)
  end
end

Hawkins::Commands::LiveServe.singleton_class.prepend(HawkinsLiveServeCharsetPatch)
