
#' Format values in a column
#'
#' Format numbers and dates displayed in a column, using JavaScript
#' [Intl.NumberFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)
#' and [Intl.DateTimeFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).
#' Only the display changes: sorting still uses the original values.
#' Use them with the `format` argument of [vcol_props()].
#'
#' @param digits Number of decimals. If `NULL`, the locale default is used.
#' @param locale A locale such as `"fr-FR"` or `"en-US"`. If `NULL` (default), the
#'  browser locale is used.
#' @param prefix,suffix Text to add before and after the formatted value.
#' @param currency Currency code, e.g. `"EUR"` or `"USD"` (for `format_currency()`).
#' @param na Text displayed for missing values.
#' @param options Other options passed to `Intl.NumberFormat` or `Intl.DateTimeFormat`,
#'  e.g. `list(notation = "compact")` or `list(weekday = "long")`.
#'
#' @return An object of class `"vtabler_format"`.
#' @export
#'
#' @name format-values
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     body_mass_g = vcol_props(format = format_number(locale = "fr-FR", suffix = " g")),
#'     bill_length_mm = vcol_props(format = format_number(digits = 2))
#'   )
#' )
#'
#' data <- data.frame(
#'   date = as.Date("2024-01-01") + c(0, 31, 60),
#'   share = c(0.152, 0.5, 0.987),
#'   price = c(9.99, 1500, 23)
#' )
#' vtable(
#'   data,
#'   columns = vcolumns(
#'     date = vcol_props(format = format_date(date_style = "long", locale = "fr-FR")),
#'     share = vcol_props(format = format_percent(digits = 1)),
#'     price = vcol_props(format = format_currency("EUR", locale = "fr-FR"))
#'   )
#' )
format_number <- function(digits = NULL,
                          locale = NULL,
                          prefix = NULL,
                          suffix = NULL,
                          na = "",
                          options = list()) {
  opts <- options
  if (!is.null(digits)) {
    opts$minimumFractionDigits <- digits
    opts$maximumFractionDigits <- digits
  }
  new_format("number", locale = locale, options = opts, prefix = prefix, suffix = suffix, na = na)
}

#' @export
#' @rdname format-values
format_percent <- function(digits = 0,
                           locale = NULL,
                           prefix = NULL,
                           suffix = NULL,
                           na = "",
                           options = list()) {
  options$style <- "percent"
  format_number(digits = digits, locale = locale, prefix = prefix, suffix = suffix, na = na, options = options)
}

#' @export
#' @rdname format-values
format_currency <- function(currency,
                            digits = NULL,
                            locale = NULL,
                            na = "",
                            options = list()) {
  options$style <- "currency"
  options$currency <- currency
  format_number(digits = digits, locale = locale, na = na, options = options)
}

#' @param date_style,time_style Style for date and time parts: `"full"`, `"long"`, `"medium"`
#'  or `"short"`. Use `time_style = NULL` to display only the date (default).
#' @param time_zone Time zone used to display date-times, e.g. `"Europe/Paris"`.
#'  If `NULL`, dates (`Date`) are displayed in UTC (so that the day does not change)
#'  and date-times (`POSIXct`) in the browser time zone.
#'
#' @export
#' @rdname format-values
format_date <- function(date_style = "medium",
                        time_style = NULL,
                        locale = NULL,
                        time_zone = NULL,
                        na = "",
                        options = list()) {
  opts <- c(
    dropNulls(list(dateStyle = date_style, timeStyle = time_style, timeZone = time_zone)),
    options
  )
  # Intl.DateTimeFormat does not allow dateStyle/timeStyle with individual components
  components <- c("weekday", "era", "year", "month", "day", "hour", "minute", "second")
  if (any(names(options) %in% components)) {
    opts$dateStyle <- NULL
    opts$timeStyle <- NULL
  }
  new_format("date", locale = locale, options = opts, na = na)
}

# Format of date-times without `format`, as printed by R: "2024-01-31 23:30:00"
# (it is the way date-times are written in the Swedish locale)
format_datetime_default <- function(x) {
  format_date(date_style = "short", time_style = "medium", locale = "sv-SE", time_zone = get_timezone(x))
}

# Time zone of date-times, NULL if unknown (the browser time zone is used)
get_timezone <- function(x) {
  tz <- attr(x, "tzone")[1]
  if (is.null(tz) || is.na(tz) || !nzchar(tz))
    tz <- Sys.timezone()
  if (is.na(tz) || !tz %in% OlsonNames())
    return(NULL)
  tz
}

new_format <- function(type, locale = NULL, options = list(), prefix = NULL, suffix = NULL, na = "") {
  structure(
    dropNulls(list(
      vtabler_format = type,
      locale = locale,
      options = if (length(options) > 0) options else NULL,
      prefix = prefix,
      suffix = suffix,
      na = na
    )),
    class = "vtabler_format"
  )
}

#' @export
#' @importFrom utils str
print.vtabler_format <- function(x, ...) {
  cat("<vtabler format:", x$vtabler_format, ">\n")
  str(unclass(x)[setdiff(names(x), "vtabler_format")], no.list = TRUE)
  invisible(x)
}
