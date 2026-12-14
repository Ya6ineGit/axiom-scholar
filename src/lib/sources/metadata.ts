import type { SourceId } from "@/types/academic";

export interface AcademicSourceInfo {
  id: SourceId;
  name: string;
  shortName: string;
  organization: string;
  description: string;
  coverage: string;
  homepageUrl: string;
  apiDocsUrl: string;
  requiresKey: boolean;
  keyEnvVar?: string;
  keyRegistrationUrl?: string;
  peerReviewPolicy: string;
}

export const ACADEMIC_SOURCES: Record<SourceId, AcademicSourceInfo> = {
  openalex: {
    id: "openalex",
    name: "OpenAlex",
    shortName: "OpenAlex",
    organization: "OurResearch",
    description:
      "Open global catalog of scholarly papers, authors, institutions, venues, and citation graphs.",
    coverage: "All disciplines · 250M+ works",
    homepageUrl: "https://openalex.org/",
    apiDocsUrl: "https://docs.openalex.org/",
    requiresKey: false,
    keyEnvVar: "OPENALEX_EMAIL",
    peerReviewPolicy:
      "Indexes both peer-reviewed journals and preprint servers. Records are checked for preprint repositories; journal articles without independent verification are labeled unverified unless corroborated.",
  },
  crossref: {
    id: "crossref",
    name: "Crossref",
    shortName: "Crossref",
    organization: "Crossref (DOI Registration Agency)",
    description:
      "Official DOI registration metadata from scholarly publishers, journals, conferences, and repositories.",
    coverage: "Multidisciplinary · 150M+ DOIs",
    homepageUrl: "https://www.crossref.org/",
    apiDocsUrl: "https://api.crossref.org/",
    requiresKey: false,
    keyEnvVar: "CROSSREF_MAILTO",
    peerReviewPolicy:
      "Provides authoritative publisher-registered DOI metadata and publication types (journal articles, proceedings, posted-content preprints).",
  },
  europepmc: {
    id: "europepmc",
    name: "Europe PMC",
    shortName: "Europe PMC",
    organization: "EMBL-EBI (European Bioinformatics Institute)",
    description:
      "Open biomedical and life sciences literature repository backed by EMBL-EBI, linking MEDLINE, PubMed Central, and preprints.",
    coverage: "Biomedical & Life Sciences · 44M+ records",
    homepageUrl: "https://europepmc.org/",
    apiDocsUrl: "https://europepmc.org/RestfulWebService",
    requiresKey: false,
    peerReviewPolicy:
      "Explicitly distinguishes peer-reviewed MEDLINE/PMC journal articles from preprints (PPR).",
  },
  pubmed: {
    id: "pubmed",
    name: "PubMed (NCBI)",
    shortName: "PubMed",
    organization: "U.S. National Library of Medicine (NIH)",
    description:
      "Authoritative biomedical and clinical research database maintained by the National Center for Biotechnology Information.",
    coverage: "Medicine & Life Sciences · 37M+ citations",
    homepageUrl: "https://pubmed.ncbi.nlm.nih.gov/",
    apiDocsUrl: "https://www.ncbi.nlm.nih.gov/books/NBK25501/",
    requiresKey: false,
    keyEnvVar: "NCBI_API_KEY",
    keyRegistrationUrl: "https://www.ncbi.nlm.nih.gov/account/",
    peerReviewPolicy:
      "MEDLINE-indexed PubMed journal articles undergo strict editorial and peer-review curation; preprints and non-journal records are distinguished via PublicationType.",
  },
  arxiv: {
    id: "arxiv",
    name: "arXiv",
    shortName: "arXiv",
    organization: "Cornell University",
    description:
      "Open-access scholarly archive for physics, mathematics, computer science, quantitative biology, finance, and statistics.",
    coverage: "STEM Preprints · 2.5M+ e-prints",
    homepageUrl: "https://arxiv.org/",
    apiDocsUrl: "https://info.arxiv.org/help/api/index.html",
    requiresKey: false,
    peerReviewPolicy:
      "Moderated preprint repository. Explicitly labeled as Preprint (Not Peer-Reviewed) unless later matched with a verified journal publication.",
  },
  core: {
    id: "core",
    name: "CORE",
    shortName: "CORE",
    organization: "The Open University & Jisc",
    description:
      "Aggregator of open-access research papers, theses, and institutional reports from universities and repositories worldwide.",
    coverage: "Institutional Repositories & Theses · 300M+ metadata records",
    homepageUrl: "https://core.ac.uk/",
    apiDocsUrl: "https://core.ac.uk/services/api",
    requiresKey: true,
    keyEnvVar: "CORE_API_KEY",
    keyRegistrationUrl: "https://core.ac.uk/services/api",
    peerReviewPolicy:
      "Collects university repository deposits, theses, and open-access articles. Treated as unverified unless corroborated by a peer-reviewed source.",
  },
  doaj: {
    id: "doaj",
    name: "DOAJ",
    shortName: "DOAJ",
    organization: "Directory of Open Access Journals",
    description:
      "Community-curated directory indexing independent, quality-controlled, peer-reviewed open-access scholarly journals.",
    coverage: "Peer-Reviewed Open Access Journals · 10M+ articles",
    homepageUrl: "https://doaj.org/",
    apiDocsUrl: "https://doaj.org/api",
    requiresKey: false,
    peerReviewPolicy:
      "Every journal in DOAJ is vetted for active peer review or editorial quality control before inclusion.",
  },
  semanticscholar: {
    id: "semanticscholar",
    name: "Semantic Scholar",
    shortName: "Semantic Scholar",
    organization: "Allen Institute for AI (AI2)",
    description:
      "AI-powered scholarly literature graph providing citation counts, influential citations, abstracts, and open-access PDF links.",
    coverage: "All Sciences · 220M+ papers",
    homepageUrl: "https://www.semanticscholar.org/",
    apiDocsUrl: "https://www.semanticscholar.org/product/api",
    requiresKey: false,
    keyEnvVar: "SEMANTIC_SCHOLAR_API_KEY",
    keyRegistrationUrl: "https://www.semanticscholar.org/product/api#api-key",
    peerReviewPolicy:
      "Aggregates journal articles, conference proceedings, and preprints; conference/journal venues are reported without claiming unverified peer review.",
  },
  laghouat: {
    id: "laghouat",
    name: "Laghouat University DSpace",
    shortName: "Laghouat DSpace",
    organization: "Université Amar Telidji de Laghouat",
    description:
      "Official institutional repository of Amar Telidji University of Laghouat indexing academic theses, dissertations, and university research.",
    coverage: "University Theses & Research · DSpace 9",
    homepageUrl: "https://dspace.lagh-univ.dz/",
    apiDocsUrl: "https://dspace.lagh-univ.dz/server/api",
    requiresKey: false,
    peerReviewPolicy:
      "Institutional university repository deposits (theses, dissertations, and articles); marked unverified unless corroborated by a peer-reviewed journal index.",
  },
};

export const SOURCE_ORDER: SourceId[] = [
  "openalex",
  "crossref",
  "europepmc",
  "pubmed",
  "arxiv",
  "doaj",
  "semanticscholar",
  "core",
  "laghouat",
];
