/**
 * Cards on /industries. Only brands already public on this site are shown.
 * To add an industry: add a card here. To add a logo: use a transparent PNG.
 */
const BLOB = "https://khayvdikir4iu4ci.public.blob.vercel-storage.com";

export interface IndustryLogo {
  name: string;
  src: string;
}

export interface IndustryCard {
  name: string;
  /** Shown beside the name. */
  brands: string;
  href: string;
  logos: IndustryLogo[];
}

const logo = (name: string, file: string): IndustryLogo => ({
  name,
  src: `${BLOB}/${file}`,
});

const PUMA = logo("PUMA", "logo-puma-f6Jh4cYYus6mF2ibPkDkfpJNaqfFZl.png");
const ABSO = logo("ABSO Essentials", "logo-abso-l9GlQ0oSPPiq6tK0zVp5b3SStvnTff.png");
const STELLAR = logo("Stellar Sanitar", "logo-stellar-UOwS1XKBagdyVB0TAoO5rl7qeEwawp.png");
const GODREJ = logo("Godrej", "Frame%201707485483.png");
const SUNROOOF = logo("Sunrooof", "logo-sunrooof-aFYqFF2TkeBvj4y0jU2sQfuT8SPfDc.png");
const KOR_KLUB = logo("Kōr Klub", "logo-kor-UemQOnjvYDAPgIJt8BCMZydhlLWEJY.png");
const DIRECTMEDS = logo("DirectMeds", "Logo.png");
const SRI_FAMILY_GUIDE = logo("Sri Family Guide", "logo-sfg-yba0Z8ST4LMgn1QWXlhthUaQLfZIvg.png");
const OWLMINDS = logo("OwlMinds", "Logo-fmDKvcPaxKW8IQmI7hGkJdbo8YgeOm.png");
const PREPMONKEY = logo("PrepMonkey", "Layer_1.png");
const BACALT = logo("BacAlt", "logo-bacalt-ke27KxNVkrr9p5FxVHUBuupxOm5LID.png");
const KIA = logo("Kia", "Frame%201707485479.png");
const MICHELIN = logo("Michelin", "images%20(1)%201.png");
const AXIS = logo("Axis Bank", "logo-axis-QMYUvwQBh8D3wsH7sgIezGmuGmInRI.png");

export const industriesIndex = {
  breadcrumbCurrent: "Industries",
  heading: "Worked with companies from a diverse set of industries",
  metaTitle: "Industries we work with | Design Asylum",
  metaDescription:
    "Manufacturing, consumer brands, home, health, edtech, biotech, automotive and banking: the industries Design Asylum has designed for, and the brands in each.",
};

export const industryCards: IndustryCard[] = [
  {
    name: "Manufacturing",
    brands: "Stellar Sanitar, Godrej",
    href: "/industries/manufacturing",
    logos: [STELLAR, GODREJ],
  },
  {
    name: "D2C and Consumer Brands",
    brands: "PUMA, ABSO Essentials",
    href: "/industries/d2c-consumer-brands",
    logos: [PUMA, ABSO],
  },
  {
    name: "Home and Interiors",
    brands: "Sunrooof, Stellar Sanitar",
    href: "/industries/home-interiors",
    logos: [SUNROOOF, STELLAR],
  },
  {
    name: "Health and Fitness",
    brands: "Kōr Klub, DirectMeds, Sri Family Guide",
    href: "/industries/health-fitness",
    logos: [KOR_KLUB, DIRECTMEDS, SRI_FAMILY_GUIDE],
  },
  {
    name: "Edtech",
    brands: "OwlMinds, PrepMonkey",
    href: "/industries/edtech",
    logos: [OWLMINDS, PREPMONKEY],
  },
  {
    name: "Science and Biotech",
    brands: "BacAlt",
    href: "/industries/science-biotech",
    logos: [BACALT],
  },
  {
    name: "Automotive and Mobility",
    brands: "Kia, Michelin",
    href: "/industries/automotive",
    logos: [KIA, MICHELIN],
  },
  {
    // No industry page yet, so the card opens the Axis Bank project.
    name: "Banking and Finance",
    brands: "Axis Bank",
    href: "/clients/axis-bank/asap",
    logos: [AXIS],
  },
];
