import { load } from "cheerio";

const SOURCE_DEFINITIONS = [
  {
    key: "linkedin",
    name: "LinkedIn",
    domains: ["linkedin.com"],
    allowedSenders: ["jobalerts-noreply", "jobalert-noreply", "jobs-noreply", "job-noreply"],
  },
  { key: "naukri", name: "Naukri", domains: ["naukri.com", "naukri.net"] },
  { key: "indeed", name: "Indeed", domains: ["indeed.com", "indeedemail.com", "indeedmail.com"] },
];

const NON_LISTING_SUBJECT_PATTERNS = [
  /password|security code|verification code|verify your email/i,
  /security advice|security alert|account security|suspicious activity|new sign[ -]?in|new login/i,
  /sign[ -]?in|log[ -]?in|welcome to|confirm your email/i,
  /message|invitation|connection|comment|liked|follow|profile view/i,
  /premium|newsletter|digest|survey|marketing|promotion/i,
  /unsubscribe|preferences|settings|account|billing|payment|subscription/i,
  /application (?:received|submitted|status|update)|interview|offer/i,
  /via linkedin|sent you|shared|viewed your profile|recommended connection/i,
];

const LISTING_SUBJECT_PATTERNS = [
  /job alert|new jobs?|jobs? for you|jobs? matching|recommended jobs?/i,
  /job opportunity|hiring|openings?|vacanc(?:y|ies)|positions?|roles?|careers?/i,
];

const BODY_SIGNAL_PATTERNS = [
  /apply (?:now|today)|view (?:job|jobs)|see (?:job|jobs)|job details/i,
  /salary|compensation|pay range|ctc|lpa|per annum/i,
  /experience|years? of experience|yrs? experience/i,
  /skills?|technologies|tech stack|requirements?|qualifications?/i,
  /responsibilities|what you(?:'|’)ll do|about the (?:role|job)/i,
  /location|remote|hybrid|on[- ]?site|full[- ]?time/i,
];

const JOB_TITLE_TERMS = [
  "engineer",
  "developer",
  "designer",
  "manager",
  "analyst",
  "consultant",
  "architect",
  "scientist",
  "specialist",
  "recruiter",
  "intern",
  "internship",
  "marketing",
  "sales",
  "accountant",
  "administrator",
  "director",
  "lead",
  "devops",
  "tester",
  "qa",
  "product",
  "software",
  "frontend",
  "backend",
  "full stack",
  "data",
  "security",
  "operations",
  "nurse",
  "officer",
  "executive",
  "associate",
  "assistant",
  "coordinator",
  "representative",
  "technician",
  "writer",
  "editor",
  "trainer",
  "teacher",
  "doctor",
  "lawyer",
  "finance",
  "accounting",
  "human resources",
  "hr",
  "customer",
  "success",
  "support",
  "content",
  "copywriter",
  "researcher",
  "relationship",
  "field sales",
  "dba",
  "sql",
  "database",
];

const COMMON_SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Angular",
  "Vue",
  "Node.js",
  "Python",
  "Java",
  "Go",
  "C#",
  "C++",
  "SQL",
  "MongoDB",
  "PostgreSQL",
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "Git",
  "Figma",
  "Tableau",
  "Power BI",
  "Machine Learning",
  "Android",
  "iOS",
];

const FOOTER_LINE_PATTERNS = [
  /^unsubscribe(?: here)?/i,
  /^manage (?:your )?(?:email )?preferences?/i,
  /^update your preferences?/i,
  /^privacy policy/i,
  /^terms (?:of service|and conditions)/i,
  /^follow us/i,
  /^download (?:the )?app/i,
  /^why am i receiving/i,
  /^you are receiving this/i,
  /^copyright/i,
  /^all rights reserved/i,
  /^view in browser/i,
  /^do not reply/i,
  /^other jobs you may like/i,
  /^similar jobs/i,
  /^recommended for you/i,
  /^manage this job alert/i,
  /^do not share this email/i,
  /^this email contains secure links/i,
  /^salaries estimated/i,
  /^indeed may be compensated/i,
  /^indeed terms of service/i,
  /^&copy;/i,
  /^find jobs$/i,
  /^sign in$/i,
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decodeHtmlEntities(value) {
  const namedEntities = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    shy: "",
    quot: '"',
  };

  return value
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (full, entity) => {
      const lowerEntity = entity.toLowerCase();
      if (namedEntities[lowerEntity]) return namedEntities[lowerEntity];
      if (lowerEntity.startsWith("#x")) {
        return String.fromCodePoint(Number.parseInt(lowerEntity.slice(2), 16));
      }
      if (lowerEntity.startsWith("#")) {
        return String.fromCodePoint(Number.parseInt(lowerEntity.slice(1), 10));
      }
      return full;
    })
    .replace(/&nbsp;/gi, " ");
}

function decodeBase64Url(value) {
  if (!value) return "";

  try {
    return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
  } catch {
    return "";
  }
}

function removeHiddenHtml(html) {
  const $ = load(html, null, false);
  $("script, style, noscript, [aria-hidden='true']").remove();
  $("[style]").each((_index, element) => {
    const style = ($(element).attr("style") || "").toLowerCase().replace(/\s/g, "");
    if (/display:none|visibility:hidden|opacity:0/.test(style)) $(element).remove();
  });
  $("[class]").each((_index, element) => {
    if (/\b(?:hidden|sr-only|visually-hidden)\b/i.test($(element).attr("class") || "")) $(element).remove();
  });
  return $.html();
}

function htmlToText(html) {
  return decodeHtmlEntities(
    removeHiddenHtml(html)
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "\n$2\n$1\n")
      .replace(/<\s*(br|hr|p|div|li|h[1-6]|tr|td|th|table)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
}

function normalizeWhitespace(value) {
  return decodeHtmlEntities(String(value || ""))
    .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .trim();
}

function cleanLines(value) {
  return normalizeWhitespace(value)
    .split(/\n+/)
    .map((line) => line.replace(/^[\s>*-]+/, "").trim())
    .filter(Boolean);
}

function getHeader(headers, name) {
  return headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase())?.value || "";
}

function getEmailAddress(value) {
  const bracketAddress = value.match(/<([^>]+)>/)?.[1];
  const plainAddress = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  return (bracketAddress || plainAddress || "").trim().toLowerCase();
}

function getSource(from) {
  const emailAddress = getEmailAddress(from);
  const domain = emailAddress.split("@")[1] || "";
  const localPart = emailAddress.split("@")[0] || "";

  const source = SOURCE_DEFINITIONS.find((item) =>
    item.domains.some((sourceDomain) => domain === sourceDomain || domain.endsWith(`.${sourceDomain}`)),
  );

  if (!source) return undefined;

  if (source.key === "linkedin" && !source.allowedSenders.includes(localPart)) return undefined;

  return source;
}

function readMessageParts(payload) {
  const plainParts = [];
  const htmlParts = [];

  function visit(part) {
    if (!part) return;

    const decoded = decodeBase64Url(part.body?.data);
    if (decoded && part.mimeType === "text/plain") plainParts.push(decoded);
    if (decoded && part.mimeType === "text/html") htmlParts.push(decoded);

    for (const child of part.parts || []) visit(child);
  }

  visit(payload);

  const htmlText = htmlParts.map(htmlToText).join("\n");
  const plainText = plainParts.join("\n");

  return {
    html: htmlParts.join("\n"),
    text: normalizeWhitespace(htmlText || plainText),
  };
}

function extractLinks(html, text) {
  const links = [];
  const anchorPattern = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = anchorPattern.exec(html))) {
    links.push({
      href: decodeHtmlEntities(match[1]),
      text: normalizeWhitespace(htmlToText(match[2])),
    });
  }

  for (const href of text.match(/https?:\/\/[^\s<>"']+/gi) || []) {
    links.push({ href: href.replace(/[),.;]+$/, ""), text: "" });
  }

  return links;
}

function isBlockedLink(link) {
  let path = "";

  try {
    path = new URL(link.href).pathname.toLowerCase();
  } catch {
    return true;
  }

  const value = `${path} ${link.text}`.toLowerCase();
  return /unsubscribe|preferences|settings|privacy|terms|tracking|pixel|login|sign-in|messages|notifications|share/.test(value) || isSearchUrl(link);
}

function isSearchUrl(link) {
  try {
    const url = new URL(link.href);
    const path = url.pathname.toLowerCase();

    return /\/jobs?\/?$/.test(path) && url.searchParams.has("q") && !url.searchParams.has("jk");
  } catch {
    return false;
  }
}

function isTrustedJobLink(link, source) {
  if (!link) return false;

  try {
    const path = new URL(link).pathname.toLowerCase();
    if (source.key === "linkedin") return /\/jobs\/view\/\d+/.test(path);
    if (source.key === "naukri") return /\/(?:jd\/)?job-listings[-/]/.test(path);
    return /^https?:$/.test(new URL(link).protocol);
  } catch {
    return false;
  }
}

function chooseApplyLink(links) {
  const candidates = links
    .map((link) => {
      try {
        const url = new URL(link.href);
        if (!/^https?:$/.test(url.protocol) || isBlockedLink(link)) return null;

        const value = `${url.href} ${link.text}`.toLowerCase();
        let score = 0;
        if (/apply|view job|job details|see job|apply now/.test(value)) score += 8;
        if (/viewjob|[?&]jk=|jobid|job-id|\/rc\/clk/.test(value)) score += 5;
        if (/\/jobs?\b|career|position|opening|role|opportunit/.test(value)) score += 3;
        if (isSearchUrl(link)) score -= 10;
        if (/linkedin|naukri|indeed/.test(url.hostname)) score += 1;

        return { href: url.href, score };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score);

  return candidates[0]?.score >= 3 ? candidates[0].href : null;
}

function isPotentialJobLink(link) {
  const hostname = (() => {
    try {
      return new URL(link.href).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();

  if (hostname.endsWith("linkedin.com")) return isTrustedJobLink(link.href, { key: "linkedin" });
  if (hostname.endsWith("naukri.com") || hostname.endsWith("naukri.net")) {
    return isTrustedJobLink(link.href, { key: "naukri" });
  }

  return Boolean(chooseApplyLink([link])) || (!isSearchUrl(link) && isUsefulTitle(link.text));
}

function chooseTitleLink(links) {
  for (const link of links) {
    if (isSearchUrl(link) || !isUsefulTitle(link.text)) continue;

    try {
      const url = new URL(link.href);
      if (/^https?:$/.test(url.protocol) && !isBlockedLink(link)) return url.href;
    } catch {
      continue;
    }
  }

  return null;
}

function getElementLinks($, element) {
  const anchors = $(element).is("a") ? [element] : $(element).find("a[href]").toArray();
  return anchors.map((anchor) => ({
    href: decodeHtmlEntities($(anchor).attr("href") || ""),
    text: normalizeWhitespace($(anchor).text()),
  }));
}

function getElementText($, element) {
  return normalizeWhitespace(htmlToText($.html(element) || ""));
}

function findJobContainer($, anchor) {
  const elements = [anchor, ...$(anchor).parents().toArray()].slice(0, 12);
  const candidates = elements.map((element) => {
    const text = getElementText($, element);
    const links = getElementLinks($, element);
    const jobLinks = links.filter(isPotentialJobLink);
    const identity = `${element.tagName || ""} ${$(element).attr("class") || ""} ${$(element).attr("id") || ""}`;
    const visibleLines = cleanLines(text).filter((line) => !isUrl(line));
    const factPatterns = [
      /company|employer/i,
      /location|remote|hybrid|on[- ]?site/i,
      /salary|₹|\$|€|£|lpa|a month|per year/i,
      /apply|experience|skills?|requirements?/i,
    ];
    const factScore = factPatterns.filter((pattern) => pattern.test(text)).length;

    if (text.length < 25 || text.length > 2500 || jobLinks.length === 0) return null;
    if (element.tagName === "a" && !/company|employer|salary|location|experience|skills?|apply|responsibilities|requirements/i.test(text)) return null;
    if (visibleLines.length < 2) return null;

    let score = 0;
    if (text.length >= 50) score += 1;
    if (JOB_TITLE_TERMS.some((term) => text.toLowerCase().includes(term))) score += 3;
    if (/job title|role|position|company|employer|salary|location|experience|skills?|apply|responsibilities|requirements|\burl\b/i.test(text)) score += 4;
    if (/job|card|result|listing|position/i.test(identity)) score += 8;
    if (/^(?:html|body|main)$/i.test(element.tagName || "")) score -= 8;
    score += factScore * 2;
    if (jobLinks.length === 1) score += 5;
    if (jobLinks.length === 2) score += 2;
    if (jobLinks.length > 2) score -= (jobLinks.length - 2) * 3;
    score -= Math.min(text.length / 300, 8);

    return { element, text, score, identity, jobLinkCount: jobLinks.length, factScore, visibleLineCount: visibleLines.length };
  }).filter(Boolean);

  const namedContainerCandidates = candidates
    .filter((candidate) => /job|card|result|listing/i.test(candidate.identity) && candidate.jobLinkCount <= 3)
    .sort((left, right) => right.factScore - left.factScore || left.text.length - right.text.length);
  if (namedContainerCandidates[0]) return namedContainerCandidates[0].element;

  const viableCandidates = candidates.filter((candidate) => candidate.score >= 8);
  viableCandidates.sort((left, right) => right.score - left.score || right.factScore - left.factScore || left.text.length - right.text.length);
  return (viableCandidates[0] || candidates.sort((left, right) => right.score - left.score)[0])?.element || null;
}

function getLabeledValue(lines, labels) {
  const pattern = new RegExp(`^(?:${labels.map(escapeRegExp).join("|")})\\s*(?:[:\\-|])\\s*(.+)$`, "i");
  const standalonePattern = new RegExp(`^(?:${labels.map(escapeRegExp).join("|")})$`, "i");

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (pattern.test(line)) return normalizeWhitespace(line.match(pattern)[1]);
    if (standalonePattern.test(line) && lines[index + 1]) return normalizeWhitespace(lines[index + 1]);
  }

  return null;
}

function cleanCandidate(value) {
  return normalizeWhitespace(value)
    .replace(/\s+/g, " ")
    .replace(/\s+\|\s+(?:linkedin|naukri|indeed).*$/i, "")
    .replace(/\s+(?:apply now|view job|see job details).*$/i, "")
    .replace(/[|:;,]+$/, "")
    .trim();
}

function isNonJobLinkText(value) {
  return /^(?:apply|view|see|save|skip|manage|add|learn|find|show|sign in|unsubscribe)\b/i.test(value.trim());
}

function getLinkTitle(value) {
  const firstLine = cleanLines(value)[0] || value;
  return cleanCandidate(firstLine.split(/\s+·\s+/)[0]);
}

function isUsefulTitle(value) {
  if (!value || value.length < 3 || value.length > 140) return false;
  if (/https?:\/\/|unsubscribe|preferences|newsletter|digest/i.test(value)) return false;
  if (/^security advice$|^security alert$|^account security$/i.test(value)) return false;
  if (/^\d+\s+new\b|^new .*?\bjob\s*:|job alert|vacanc(?:y|ies)\s+in\b|these jobs match|saved job alert/i.test(value)) return false;
  return JOB_TITLE_TERMS.some((term) => value.toLowerCase().includes(term));
}

function isValidTitleValue(value) {
  if (!value || value.length < 2 || value.length > 140) return false;
  return !/https?:\/\/|unsubscribe|preferences|newsletter|digest|salary|location|company|security advice|security alert|^new .*?\bjob\s*:/i.test(value);
}

function isJobTitleLine(line) {
  if (!isUsefulTitle(line) || /[.!?]$/.test(line)) return false;
  if (/^(?:we|you|our|this|the|join|build|work|responsible|looking|about|as a)\b/i.test(line)) return false;
  return true;
}

function extractTitle(subject, lines, links = []) {
  const labeledTitle = getLabeledValue(lines, ["job title", "title", "role", "position"]);
  if (isValidTitleValue(labeledTitle)) return cleanCandidate(labeledTitle);

  const titleLinks = links
    .map((link) => ({ ...link, title: getLinkTitle(link.text), text: cleanCandidate(link.text) }))
    .filter((link) => link.title && !isSearchUrl(link) && !isNonJobLinkText(link.title) && !isFooterLine(link.title));
  const usefulTitleLink = titleLinks
    .filter((link) => isUsefulTitle(link.title))
    .sort((left, right) => left.title.length - right.title.length)[0];
  if (usefulTitleLink) return usefulTitleLink.title;

  const validTitleLink = titleLinks
    .filter((link) => isValidTitleValue(link.title))
    .sort((left, right) => left.title.length - right.title.length)[0];
  if (validTitleLink) return validTitleLink.title;

  const subjectCandidate = cleanCandidate(
    subject
      .replace(/^(?:re|fwd|fw)\s*:\s*/i, "")
      .replace(/^(?:job alert|new jobs?|jobs? for you|jobs? matching|recommended jobs?)\s*(?:for you)?\s*[:|-]?\s*/i, "")
      .replace(/\s*[-|:]\s*(?:linkedin|naukri|indeed).*$/i, ""),
  );
  if (isUsefulTitle(subjectCandidate)) return subjectCandidate;

  const bodyTitle = lines.find((line) => isUsefulTitle(line) && !isFooterLine(line));
  return bodyTitle ? cleanCandidate(bodyTitle) : null;
}

function getLinkedInDetails(title, links, source, lines = []) {
  if (source?.key !== "linkedin") return {};

  const cleanTitle = cleanCandidate(title);
  const previewText = links
    .map((link) => cleanCandidate(link.text))
    .filter((text) => text.length > cleanTitle.length && text.toLowerCase().includes(cleanTitle.toLowerCase()))
    .sort((left, right) => right.length - left.length)[0];

  let detailsText = "";
  if (previewText) {
    const titleStart = previewText.toLowerCase().indexOf(cleanTitle.toLowerCase());
    detailsText = previewText
      .slice(titleStart + cleanTitle.length)
      .replace(/^\s+/, "")
      .replace(/\s+(?:easy apply|actively recruiting|fast growing|promoted)\b.*$/i, "")
      .trim();
  }

  if (!detailsText) {
    detailsText = lines
      .map(cleanCandidate)
      .find((line) => line.includes("·") && !isUrl(line) && !isNonJobLinkText(line)) || "";
  }

  const details = detailsText.split(/\s+·\s+/).map(cleanCandidate).filter(Boolean);

  return {
    company: details[0] || null,
    location: details[1] || null,
  };
}

function getExplicitApplyLink(lines) {
  const value = getLabeledValue(lines, ["apply link", "apply url", "application url", "url", "link"]);
  const urlValue = value?.match(/https?:\/\/[^\s<>"']+/i)?.[0];
  if (!urlValue) return null;

  try {
    const url = new URL(urlValue.replace(/[),.;]+$/, ""));
    return /^https?:$/.test(url.protocol) && !isBlockedLink({ href: url.href, text: "" }) ? url.href : null;
  } catch {
    return null;
  }
}

function extractCompany(subject, lines, title, links = [], source) {
  const linkedinDetails = getLinkedInDetails(title, links, source, lines);
  if (linkedinDetails.company) return cleanCompanyName(linkedinDetails.company);

  const labeledCompany = getLabeledValue(lines, ["company", "employer", "organization"]);
  if (labeledCompany && labeledCompany.length <= 120 && !isNoiseCompany(labeledCompany)) return cleanCompanyName(labeledCompany);

  const subjectCompany = subject.match(/\b(?:at|@|with)\s+(.+?)(?:\s*[|:-]\s*.*)?$/i)?.[1];
  if (subjectCompany && subjectCompany.length <= 120 && !isNoiseCompany(subjectCompany)) return cleanCompanyName(subjectCompany);

  const titleIndex = title ? lines.findIndex((line) => line === title) : -1;
  const nearbyLine = lines.slice(Math.max(0, titleIndex + 1), titleIndex + 4).find((line) => {
    return line.length >= 2 && line.length <= 100 && !isFieldLine(line) && !isFooterLine(line) && !isUrl(line) && !isNoiseCompany(line);
  });

  return nearbyLine ? cleanCompanyName(nearbyLine) : null;
}

function cleanCompanyName(value) {
  return cleanCandidate(value).replace(/\s+\d+(?:\.\d+)?$/, "").trim();
}

function isNoiseCompany(value) {
  return /these jobs match|saved job alert|freshers? with|strong coding|problem-solving|we are looking|this email contains|do not share|manage this job alert|salary|location|easily apply/i.test(value);
}

function extractLocation(lines, title, company, links = [], source) {
  const linkedinDetails = getLinkedInDetails(title, links, source, lines);
  if (linkedinDetails.location) return [cleanCandidate(linkedinDetails.location)];

  const labeledLocation = getLabeledValue(lines, ["location", "job location", "work location", "based in"]);
  if (labeledLocation) return [cleanCandidate(labeledLocation)];

  const titleIndex = title ? lines.findIndex((line) => line === title) : -1;
  const companyIndex = company
    ? lines.findIndex((line) => normalizeJobValue(line).startsWith(normalizeJobValue(company)))
    : -1;
  const startIndex = companyIndex >= 0 ? companyIndex + 1 : Math.max(0, titleIndex + 1);
  const nearbyLines = lines.slice(startIndex, startIndex + 5);
  const locationLine = nearbyLines.find((line) => isLikelyLocationLine(line));

  return locationLine ? [cleanCandidate(locationLine)] : [];
}

function isLikelyLocationLine(line) {
  if (!line || line.length < 3 || line.length > 120) return false;
  if (isUrl(line) || isFooterLine(line)) return false;
  if (/salary|₹|\$|€|£|lpa|month|year|apply|experience|skills?|new jobs?|vacanc(?:y|ies)|alert|saved job|just posted|posted|ago|walk-in|^\d+(?:\.\d+)?$/i.test(line)) return false;
  return /,|\b(remote|hybrid|on[- ]?site|onsite)\b/i.test(line) || /^[A-Za-z0-9][A-Za-z0-9 .,'()&/-]+$/.test(line);
}

function parseNumericValue(value, unit = "") {
  const number = Number.parseFloat(value.replace(/,/g, ""));
  if (!Number.isFinite(number)) return null;
  if (/lpa|lakh/i.test(unit)) return number * 100000;
  if (/k/i.test(unit)) return number * 1000;
  return number;
}

function extractSalary(text, lines) {
  const labeledSalary = getLabeledValue(lines, ["salary", "compensation", "pay", "ctc"]);
  const value = labeledSalary || text.match(/(?:₹|INR|Rs\.?|\$|€|£)\s?[\d,]+(?:\.\d+)?(?:\s*(?:-|to)\s*(?:₹|INR|Rs\.?|\$|€|£)?\s?[\d,]+(?:\.\d+)?)?(?:\s*(?:LPA|lakhs?|a\s+month|per annum|per year|per month|monthly|annually))?/i)?.[0] || text.match(/\b\d+(?:\.\d+)?\s*(?:-|to)\s*\d+(?:\.\d+)?\s*(?:LPA|lakhs?)\b/i)?.[0];
  if (!value) return null;

  const currency = /₹|INR|Rs\.?/i.test(value) ? "INR" : /\$/.test(value) ? "USD" : /€/.test(value) ? "EUR" : /£/.test(value) ? "GBP" : null;
  const numbers = value.match(/\d+(?:,\d+)*(?:\.\d+)?/g) || [];
  const unit = value.match(/LPA|lakhs?|k/i)?.[0] || "";
  const numericValues = numbers.map((number) => parseNumericValue(number, unit));
  const period = /month|monthly/i.test(value) ? "month" : /hour|hourly/i.test(value) ? "hour" : "year";

  return {
    displayText: cleanCandidate(value),
    min: numericValues[0] || null,
    max: numericValues[1] || numericValues[0] || null,
    currency,
    period,
  };
}

function extractExperience(text, lines) {
  const labeledExperience = getLabeledValue(lines, ["experience", "work experience", "years of experience"]);
  const value = labeledExperience || text.match(/\b\d+(?:\.\d+)?\s*(?:-|to)\s*\d+(?:\.\d+)?\s*(?:years?|yrs?)/i)?.[0] || text.match(/\b\d+(?:\.\d+)?\+?\s*(?:years?|yrs?)\b/i)?.[0];
  if (!value) return null;

  const numbers = value.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  return {
    displayText: cleanCandidate(value),
    minYears: numbers[0] ?? null,
    maxYears: numbers[1] ?? numbers[0] ?? null,
  };
}

function extractSkills(text, lines) {
  const labeledSkills = getLabeledValue(lines, ["skills", "required skills", "key skills", "technologies", "tech stack"]);
  const skills = labeledSkills
    ? labeledSkills.split(/[,|;/]+/).map(cleanCandidate).filter((skill) => skill.length >= 2 && skill.length <= 40)
    : [];

  for (const skill of COMMON_SKILLS) {
    if (new RegExp(`\\b${escapeRegExp(skill)}\\b`, "i").test(text) && !skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      skills.push(skill);
    }
  }

  return skills.slice(0, 12);
}

function isUrl(value) {
  return /^https?:\/\//i.test(value);
}

function isFooterLine(line) {
  return FOOTER_LINE_PATTERNS.some((pattern) => pattern.test(line));
}

function isFieldLine(line) {
  return /^(?:job title|title|role|position|company|employer|organization|location|job location|work location|salary|compensation|pay|ctc|experience|work experience|skills|required skills|key skills|technologies|tech stack)\s*[:|-]/i.test(line);
}

function buildDescription(lines, title) {
  const descriptionLines = [];
  let collectingSection = false;

  for (const line of lines) {
    if (isFooterLine(line) || /^(?:apply|view job|see job|job details)\b/i.test(line)) {
      if (collectingSection) break;
      continue;
    }

    if (/^(?:job description|about the (?:role|job)|responsibilities|requirements|qualifications|what (?:you|we)(?:'|’)ll do)\s*:?/i.test(line)) {
      collectingSection = true;
      const value = line.replace(/^(?:job description|about the (?:role|job)|responsibilities|requirements|qualifications|what (?:you|we)(?:'|’)ll do)\s*:?/i, "").trim();
      if (value) descriptionLines.push(value);
      continue;
    }

    if (collectingSection) {
      if (descriptionLines.length >= 30) break;
      if (!isUrl(line) && !isFieldLine(line)) descriptionLines.push(line.replace(/https?:\/\/\S+/gi, "").trim());
      continue;
    }
  }

  if (!descriptionLines.length) {
    const titleIndex = title ? lines.findIndex((line) => line === title) : -1;
    for (const line of lines.slice(Math.max(0, titleIndex + 1))) {
      if (isFooterLine(line) || /^(?:apply|view job|see job|job details|other jobs|similar jobs)\b/i.test(line)) break;
      if (isUrl(line) || isFieldLine(line) || line.length < 20) continue;
      descriptionLines.push(line.replace(/https?:\/\/\S+/gi, "").trim());
      if (descriptionLines.length >= 12) break;
    }
  }

  return normalizeWhitespace(descriptionLines.filter(Boolean).join("\n")).slice(0, 5000) || null;
}

function normalizeJobValue(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "").trim();
}

function jobsAreDuplicates(firstJob, secondJob) {
  const firstUrl = normalizeJobValue(firstJob.applyLink);
  const secondUrl = normalizeJobValue(secondJob.applyLink);
  if (firstUrl && secondUrl && firstUrl === secondUrl) return true;

  const sameTitle = normalizeJobValue(firstJob.title) === normalizeJobValue(secondJob.title);
  const firstCompany = normalizeJobValue(firstJob.company);
  const secondCompany = normalizeJobValue(secondJob.company);
  const firstLocation = normalizeJobValue((firstJob.location || []).join(" "));
  const secondLocation = normalizeJobValue((secondJob.location || []).join(" "));

  return Boolean(sameTitle && firstCompany && firstCompany === secondCompany && firstLocation === secondLocation);
}

function mergeJobs(oldJob, newJob) {
  return {
    ...oldJob,
    company: oldJob.company || newJob.company,
    location: oldJob.location?.length ? oldJob.location : newJob.location,
    salary: oldJob.salary || newJob.salary,
    experience: oldJob.experience || newJob.experience,
    skills: oldJob.skills?.length ? oldJob.skills : newJob.skills,
    description: oldJob.description || newJob.description,
    applyLink: oldJob.applyLink || newJob.applyLink,
  };
}

function removeDuplicateJobs(jobs) {
  const uniqueJobs = [];

  for (const job of jobs) {
    const duplicateIndex = uniqueJobs.findIndex((savedJob) => jobsAreDuplicates(savedJob, job));
    if (duplicateIndex === -1) {
      uniqueJobs.push(job);
    } else {
      uniqueJobs[duplicateIndex] = mergeJobs(uniqueJobs[duplicateIndex], job);
    }
  }

  return uniqueJobs;
}

function hasNonListingSubject(subject) {
  return NON_LISTING_SUBJECT_PATTERNS.some((pattern) => pattern.test(subject));
}

function isJobListing(subject, text, applyLink, hasCardFields = false, source) {
  if (hasNonListingSubject(subject)) return false;

  const hasTrustedJobLink = isTrustedJobLink(applyLink, source);
  const subjectScore = LISTING_SUBJECT_PATTERNS.some((pattern) => pattern.test(subject)) ? 3 : 0;
  const bodyScore = BODY_SIGNAL_PATTERNS.filter((pattern) => pattern.test(text)).length;
  const linkScore = hasTrustedJobLink ? 3 : 0;
  const hasStrongSignal = Boolean(applyLink) || /salary|compensation|experience|skills?|requirements?|responsibilities|location|remote|hybrid|apply|₹|\$|€|£|lpa|a month/i.test(text);

  const hasEnoughTextSignals = subjectScore + Math.min(bodyScore, 4) + linkScore >= 5;
  return hasCardFields || hasTrustedJobLink || (hasStrongSignal && hasEnoughTextSignals);
}

function createJobListing({ message, source, subject, titleSubject = subject, dateHeader, lines, links, index }) {
  const blockText = normalizeWhitespace(lines.join("\n"));
  const explicitApplyLink = getExplicitApplyLink(lines);
  const applyLink = isTrustedJobLink(explicitApplyLink, source)
    ? explicitApplyLink
    : chooseApplyLink(links) || chooseTitleLink(links);
  const title = extractTitle(titleSubject, lines, links);
  const company = title ? extractCompany("", lines, title, links, source) : null;
  const location = title ? extractLocation(lines, title, company, links, source) : [];
  const hasCardFields = Boolean(company && !isNoiseCompany(company) && location.length > 0);

  if (!title || !isJobListing(subject, blockText, applyLink, hasCardFields, source)) {
    return null;
  }
  if (/^security advice$|^security alert$|^account security$/i.test(title)) return null;
  if (!applyLink && (!company || isNoiseCompany(company) || location.length === 0)) return null;

  return {
    id: `${message.id}-${index}`,
    emailId: message.id,
    title,
    company,
    location,
    salary: extractSalary(blockText, lines),
    experience: extractExperience(blockText, lines),
    skills: extractSkills(blockText, lines),
    description: buildDescription(lines, title),
    applyLink,
    source: source.name,
    dateReceived: getReceivedDate(message, dateHeader),
  };
}

function getExpectedJobCount(subject) {
  const match = subject.match(/\band\s+(\d+)\s+more\s+new\s+jobs?\b/i);
  if (match) return Number.parseInt(match[1], 10) + 1;

  const numberAtStart = subject.match(/^\s*(\d+)\s+new\b/i);
  if (numberAtStart) return Number.parseInt(numberAtStart[1], 10);

  if (/\s(?:at|@)\s/i.test(subject) && !/\bmore\b/i.test(subject)) return 1;
  return null;
}

function extractHtmlJobListings(message, source, subject, dateHeader, html) {
  const $ = load(html);
  const listings = [];
  const signatures = new Map();

  $("a[href]").each((_index, anchor) => {
    const anchorLink = {
      href: decodeHtmlEntities($(anchor).attr("href") || ""),
      text: normalizeWhitespace($(anchor).text()),
    };
    if (!isPotentialJobLink(anchorLink)) return;

    const container = findJobContainer($, anchor);
    if (!container) return;

    const containerHtml = $.html(container) || "";
    const lines = cleanLines(htmlToText(containerHtml));
    const listing = createJobListing({
      message,
      source,
      subject,
      titleSubject: "",
      dateHeader,
      lines,
      links: getElementLinks($, container),
      index: listings.length,
    });
    if (!listing) return;

    const signature = [listing.title, listing.company, listing.location.join("|")]
      .map((value) => normalizeWhitespace(value || "").toLowerCase())
      .join("|");
    if (!signatures.has(signature)) {
      signatures.set(signature, listings.length);
      listings.push(listing);
    }
  });

  return removeDuplicateJobs(listings).map((listing, index) => ({ ...listing, id: `${message.id}-${index}` }));
}

function extractTextJobListings(message, source, subject, dateHeader, text) {
  const lines = cleanLines(text);
  const blocks = getJobBlocks(lines);

  const jobs = blocks
    .map((blockLines, index) => createJobListing({
      message,
      source,
      subject,
      titleSubject: blocks.length === 1 ? subject : "",
      dateHeader,
      lines: blockLines,
      links: extractLinks("", blockLines.join("\n")),
      index,
    }))
    .filter(Boolean);

  return removeDuplicateJobs(jobs).map((job, index) => ({ ...job, id: `${message.id}-${index}` }));
}

function getReceivedDate(message, dateHeader) {
  const internalDate = Number(message.internalDate);
  if (Number.isFinite(internalDate) && internalDate > 0) return new Date(internalDate).toISOString();

  const parsedDate = new Date(dateHeader);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate.toISOString();
}

export function getAllowedSourceQuery() {
  const domains = SOURCE_DEFINITIONS.flatMap((source) => source.domains);
  return `{${domains.map((domain) => `from:${domain}`).join(" ")}} -label:spam -label:trash newer_than:365d`;
}

export function getSourceName(from) {
  return getSource(from)?.name || null;
}

export function getSafeLimit(value, fallback = 50) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, 1), 500);
}

export function isLikelyJobAlert(subject, snippet, from = "") {
  const combined = `${subject || ""}\n${snippet || ""}`;
  const hasAlertSubject = /job alert|new .*\bjobs?\b|jobs? for you|vacanc(?:y|ies)|hiring|openings?|positions?|roles?|careers?|job opportunity|\bjobs?\b/i.test(subject);
  const hasJobContent = /apply|easily apply|salary|compensation|₹|\$|€|£|lpa|location|remote|hybrid|saved job alert|job details/i.test(combined);

  return Boolean(getSource(from)) && !hasNonListingSubject(subject || "") && hasAlertSubject && hasJobContent;
}

function getJobBlocks(lines) {
  const titleIndexes = lines.reduce((indexes, line, index) => {
    if (isJobTitleLine(line)) indexes.push(index);
    return indexes;
  }, []);

  if (titleIndexes.length === 0) return [lines];

  return titleIndexes.map((start, index) => lines.slice(start, titleIndexes[index + 1] || lines.length));
}

export function extractJobListings(message) {
  const headers = message.payload?.headers || [];
  const from = getHeader(headers, "From");
  const source = getSource(from);

  if (!source) return [];

  const subject = normalizeWhitespace(getHeader(headers, "Subject"));
  const dateHeader = getHeader(headers, "Date");
  const content = readMessageParts(message.payload);
  const text = normalizeWhitespace(`${content.text}\n${message.snippet || ""}`);
  const htmlListings = content.html
    ? extractHtmlJobListings(message, source, subject, dateHeader, content.html)
    : [];
  const textListings = extractTextJobListings(message, source, subject, dateHeader, text);
  const expectedJobCount = getExpectedJobCount(subject);
  const cleanHtmlListings = removeDuplicateJobs(htmlListings);
  const cleanTextListings = removeDuplicateJobs(textListings);

  if (expectedJobCount && cleanHtmlListings.length === expectedJobCount) return cleanHtmlListings;
  if (expectedJobCount && cleanTextListings.length === expectedJobCount) return cleanTextListings;

  if (expectedJobCount && cleanHtmlListings.length > 0 && cleanTextListings.length > 0) {
    const htmlDistance = Math.abs(cleanHtmlListings.length - expectedJobCount);
    const textDistance = Math.abs(cleanTextListings.length - expectedJobCount);
    return htmlDistance <= textDistance ? cleanHtmlListings : cleanTextListings;
  }

  if (cleanHtmlListings.length > 0) return cleanHtmlListings;
  return cleanTextListings;
}
