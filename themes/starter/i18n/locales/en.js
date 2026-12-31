/**
 * English (en) dictionary for Starter Theme (LifeOS)
 * World-class product marketing copy for LifeOS
 */
const en = {
  brand: {
    title: 'LifeOS',
    slogan: 'The Self-Operating Digital Life System for Knowledge Workers & Creators'
  },
  header: {
    blog: 'Creator Guide',
    switchLang: 'Switch Language',
    langZh: '中',
    langEn: 'EN'
  },
  hero: {
    badge: 'LifeOS 2.0 · Built for Solopreneurs & Creators',
    title: 'LifeOS',
    subtitle:
      'The All-in-One Digital Life Operating System<br class="hidden sm:inline" />Built on Notion for Creators, Solopreneurs, and Knowledge Workers.',
    button1: 'Get LifeOS Today →',
    button2: 'Explore Architecture ↓',
    metrics: [
      { title: '0 Clutter', desc: 'One central operating system for life' },
      { title: '100% Closed Loop', desc: 'From raw input to measurable output' },
      { title: '2–10 min', desc: 'Effortless daily micro-maintenance' },
      { title: '1 = Team', desc: 'The operating backbone for solopreneurs' }
    ]
  },
  features: {
    badge: 'Turn Knowledge into Action',
    title: 'Turn Knowledge into Disciplined Execution',
    subtitle:
      'Information is overloaded in the AI era. What matters is the ability to turn insights into disciplined execution.',
    feature1: {
      tag: 'Adaptive Execution · On Demand',
      index: '01 / EXECUTION',
      title: 'Adaptive Execution: Scale freely from quick todos to year-long campaigns (Levels 1 to 4)',
      desc:
        'Never forces overhead. Ad-hoc tasks execute at Level 1, short projects at Level 2, and major milestones at Levels 3–4. Pure velocity, zero friction.',
      button: 'Explore Adaptive Execution',
      levels: [
        { level: '1', title: 'Ad-hoc Todos', desc: 'Capture & execute in seconds' },
        { level: '2', title: 'Short Projects', desc: 'Project → Tasks auto-roll' },
        { level: '3', title: 'Milestone Focus', desc: 'Goal → Projects staged breakdown' },
        { level: '4', title: 'Strategic Campaigns', desc: 'Gated milestones through completion' }
      ]
    },
    feature2: {
      tag: 'Gamified Motivation',
      index: '02 / MOTIVATION',
      title: 'Dopamine Instant Feedback: Earn EXP & tokens immediately upon task completion to crush procrastination',
      desc:
        'Say goodbye to ascetic willpower. Completing tasks deposits EXP and coins automatically into your account, redeemable for real rewards.',
      button: 'Explore Gamification',
      expTitle: 'Action Energy (EXP)',
      expToday: '+15 Earned Today',
      coinTitle: 'Knowledge Coins',
      coinMall: 'Redeem in Wish Store →'
    },
    feature3: {
      tag: 'Living Knowledge Assets',
      index: '03 / SECOND BRAIN',
      title: 'Living Second Brain: Transform stagnant notes into active execution assets',
      desc:
        'Dual-linked PARA & Zettelkasten architecture. Fleeting thoughts, reading highlights, and projects link organically to keep knowledge alive.',
      button: 'Explore Second Brain',
      pipeline: [
        { title: 'Auto-capture fleeting thoughts & reading notes' },
        { title: 'PARA bi-directional linked graph powering projects' },
        { title: 'Spaced repetition for active recall' }
      ]
    },
    feature4: {
      tag: 'Single Life Hub · Lifelong Mastery',
      index: '04 / LIFE OS',
      title: 'End Digital Fragmentation: Assemble your scattered life into one cohesive landscape',
      desc:
        'Stop jumping across siloed apps. Goals & Action, Second Brain, Gamification, Retrospectives, and Habits & Health unite into a lifelong operating system.',
      button: 'Get Single Life Hub',
      pillars: [
        { title: 'Goals & Action', desc: 'Clear direction broken down step by step' },
        { title: 'Knowledge Base', desc: 'Lifelong wisdom ready to deploy' },
        { title: 'Achievements & Rewards', desc: 'Visible progress and meaningful rewards' },
        { title: 'Time & Retrospectives', desc: 'Capture traces and compound insights' },
        { title: 'Habits & Wellness', desc: 'Solid daily foundation for long-term health' }
      ]
    }
  },
  brandSection: {
    title: 'Connect fragmented apps into a single self-operating life hub',
    items: [
      {
        name: 'Instant Mobile Quick-Capture',
        icon: 'zap',
        desc: 'Frictionless capture of fleeting inspiration anywhere'
      },
      {
        name: 'Auto Reading Notes Sync',
        icon: 'book',
        desc: 'Highlights and notes synced directly into personal assets'
      },
      {
        name: 'AI Assistant & Automation',
        icon: 'bot',
        desc: 'Daily briefs and insights curated by your AI copilot'
      },
      {
        name: '100% Private & Cross-Device',
        icon: 'lock',
        desc: 'Native data ownership accessible across desktop and mobile'
      }
    ]
  },
  modules: {
    badge: 'Multi-Device · Context-Specific',
    title: '3 Contextual Workspaces: Always see only what matters right now',
    desc:
      'Panoramic command on Desktop, lightweight capture on Mobile, zero-distraction Focus mode. Seamless context switching.',
    desktop: {
      title: 'Desktop Command',
      desc: 'Left navigation · Center execution arena · Right feedback mirror. Full-featured command console.',
      windowTitle: 'Desktop Panoramic Console',
      scrollTip: 'Scroll window up & down'
    },
    mobile: {
      title: 'Mobile Capture',
      desc: '9 one-tap actions. Capture thoughts, check off today’s todos, and track habits in 1 second.'
    },
    focus: {
      title: 'Deep Focus',
      desc: 'Mute all distraction. Single-task execution mode to protect your deep flow state.'
    }
  },
  pricing: {
    tag: 'One Investment · A Lifetime of Compounding Leverage',
    title: 'Choose the edition that best empowers your digital life',
    subtitle: 'All editions grant lifetime access with zero recurring subscriptions',
    currencyCny: '🇨🇳 CNY Checkout (¥)',
    currencyUsd: '🌐 Global / USD ($)',
    period: 'Lifetime Access',
    plan1: {
      title: 'Action Pioneer',
      price: '89',
      usdPrice: '89',
      currency: '$',
      period: 'Lifetime Access',
      header: 'For proactive action-takers seeking clarity and order',
      features: [
        'Complete LifeOS core system access',
        '15-minute quickstart video & text tutorials',
        'Continuously updated workflow templates'
      ],
      button: 'Get Pioneer Edition'
    },
    plan2: {
      badge: 'Most Popular · 90% Choose This',
      title: 'Solopreneur Pro',
      price: '119',
      usdPrice: '119',
      currency: '$',
      period: 'Lifetime Access',
      header: 'For creators building scalable personal leverage',
      features: [
        'All Action Pioneer features included',
        'Exclusive VIP community access',
        'Lifetime multi-app automation sync support',
        'Bonus LifeOS Agent Skill updates'
      ],
      button: 'Get Pro Edition'
    },
    plan3: {
      badge: 'Premium Edition',
      title: 'Evolution Elite',
      price: '129',
      usdPrice: '129',
      currency: '$',
      period: 'Lifetime Access',
      header: 'For thinkers seeking a bespoke digital operating system',
      features: [
        'All Solopreneur Pro features included',
        'Lifetime major version upgrades',
        '1-on-1 personalized setup guidance'
      ],
      button: 'Get Elite Edition'
    },
    student: {
      badge: '🚀 Student / Youth Grant:',
      note: 'Verify student status for an exclusive 10% discount',
      button: 'View Verification →'
    }
  },
  testimonials: {
    tag: 'Loved by Global Creators',
    title: 'What Creators & Solopreneurs Say',
    subtitle: 'Real feedback from knowledge workers, builders, and solopreneurs',
    items: [
      {
        nickname: 'Kaito (Global Nomad)',
        text:
          'In the AI era, compute is cheap but your personal context is invaluable. LifeOS connects my reading notes, ideas, and AI workflows into a solid bedrock. Opening my dashboard every morning feels like commanding an entire company by myself.'
      },
      {
        nickname: 'Elena R. (Writer & Designer)',
        text:
          'What I cherish most is how forgiving it is. Quick tasks take one tap; only serious projects get broken down. Even on off days when I finish just one todo, there is zero guilt tripping. It adapts to my rhythm rather than forcing me to work for the template.'
      },
      {
        nickname: 'Marcus Chen (Indie Hacker)',
        text:
          'As a severe procrastinator, the reward mechanism is pure genius. Breaking massive goals into micro-tasks and seeing coins drop immediately changed my psychology. I turned agonizing discipline into an addictive RPG.'
      },
      {
        nickname: 'Woody M. (Product Strategist)',
        text:
          'The timeline log integration blew me away. Quick notes captured throughout the week automatically compile into my weekend retrospective. No more digging through chat history—high-quality reviews in just 2 minutes.'
      },
      {
        nickname: 'Shin (Systems Architect)',
        text:
          'Only someone who built Notion systems understands how smooth this architecture is. My previous databases lagged terribly. LifeOS handles tens of thousands of words instantly. It saves hundreds of hours of trial and error.'
      },
      {
        nickname: 'Sora N. (Freelance Consultant)',
        text:
          'Managing multiple client projects across fragmented apps was overwhelming. LifeOS unifies projects, inputs, and finances into one screen. Spending 3 minutes setting today’s anchors gives me total control over my day.'
      }
    ]
  },
  faq: {
    tag: 'Clarity & Guarantees',
    title: 'Frequently Asked Questions',
    subtitle: 'Everything you need to know before getting started',
    desc: '15-min onboarding, zero learning curve, 100% data privacy & lifetime access',
    support: 'Have more questions? Reach out to support anytime.',
    items: [
      {
        q: 'Can beginners use this if they have never used Notion?',
        a:
          'Absolutely. You don’t need any experience with formulas or complex databases. The system includes step-by-step video tutorials and visual guides to get you up and running within 15 minutes.'
      },
      {
        q: 'How is LifeOS delivered and activated?',
        a:
          'Delivery is <b>100% automated and instant</b> upon checkout:<br />① You will immediately see the duplicate link and setup instructions on screen;<br />② A confirmation email containing your permanent license link and starter guide will be sent to your email.<br />Simply sign in to your Notion account and click "Duplicate" in the top-right corner.'
      },
      {
        q: 'What is the refund policy?',
        a:
          'Because LifeOS is a <b>digital product consisting of proprietary Notion database architectures, automated workflows, and Agent Skills</b>, duplicating the template grants irrevocable access to the full source system. Therefore, <b>all sales are final once delivered</b>. Please review the live demo and reach out if you have any questions prior to purchase.'
      },
      {
        q: 'What are the differences between editions, and which should I choose?',
        a:
          '<b>Action Pioneer ($89)</b>: Full core system, 15-minute onboarding guide, and workflow templates. Perfect for individuals seeking immediate structure.<br /><br /><b>Solopreneur Pro ($119 · Most Popular)</b>: Everything in Pioneer plus exclusive community access, lifetime multi-app automation sync support, and ongoing Agent Skill updates. Ideal for creators and solopreneurs.<br /><br /><b>Evolution Elite ($129)</b>: The ultimate package with lifetime major upgrades and 1-on-1 onboarding guidance.'
      },
      {
        q: 'Do I need a paid Notion subscription?',
        a:
          '<b>Not at all!</b> LifeOS is engineered specifically to run smoothly on Notion’s standard Free Plan. You will never need to pay an ongoing subscription to Notion to use this system.'
      },
      {
        q: 'Can I get an invoice or receipt?',
        a:
          'Yes. A formal digital VAT / invoice receipt is generated automatically upon checkout via Creem / Stripe and emailed directly to your inbox.'
      }
    ]
  },
  footer: {
    blogTitle: 'Creator Guide',
    blogDesc: 'In-depth essays on personal systems, leverage, and AI workflows.',
    colProduct: 'Product',
    features: 'Features',
    faq: 'FAQ',
    colLegal: 'Legal',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    colSupport: 'Support & Contact',
    communityDesc: 'Questions about features, editions, or workflows? We are here to help.',
    qrTitle: 'Direct Support',
    qrDesc: 'Reach out for setup & guidance',
    qrSub: 'Dedicated assistance for creators',
    copyright: 'LifeOS · All-in-One Digital Life Operating System. All rights reserved.'
  },
  payModal: {
    badge: '⚡ Official License · Lifetime Access',
    title: 'Get {name}',
    desc: 'Upon checkout, your LifeOS template link and onboarding guide will be delivered to your email instantly.',
    channelWechat: '🇨🇳 WeChat Pay (¥)',
    channelCreem: '🌐 Global Credit Card / Creem ($)',
    channelTitle: 'Select Payment Channel',
    nameLabel: 'Your Name',
    namePlaceholder: 'e.g. Alex / Creator',
    emailLabel: 'Delivery Email',
    emailPlaceholder: 'Enter your email for instant delivery',
    customDomainPlaceholder: 'domain.com',
    discountLabel: 'Discount Code',
    discountOptional: '(Optional)',
    discountPlaceholder: 'Enter promo code if available',
    verifyBtn: 'Apply',
    verifyingBtn: 'Checking...',
    appliedBtn: '✓ Applied',
    selectedPlan: 'Selected Edition',
    settlement: 'Payment Method',
    originalPrice: 'Regular Price',
    discountAmount: 'Discount',
    totalPayable: 'Total Due (Lifetime)',
    notice:
      'Notice: LifeOS is a digital virtual asset containing Notion templates and workflows. Due to immediate duplication access, purchases are non-refundable once delivered.',
    payBtnWechat: 'Pay ¥{price}',
    payBtnCreem: 'Proceed to Secure Checkout (${price})',
    trustCreem: '🔒 Creem Official Checkout',
    trustWechat: '🔒 Official Payment',
    trustInstant: '⚡ Instant Delivery',
    trustDigital: '📦 Digital Asset',
    loadingTitle: 'Generating secure checkout order...',
    loadingCreem: 'Redirecting to Creem Secure Checkout...',
    qrScan: 'Please scan using WeChat to complete payment',
    qrAutoRedirect: 'Page will automatically advance upon payment completion',
    orderNo: 'Order ID',
    actualAmount: 'Amount Paid',
    successBadge: 'Purchased · {name}',
    successTitle: '🎉 Payment Successful',
    successDesc: 'Your template link and onboarding guide have been sent to:',
    successNote:
      'Usually delivered to your email in 1~3 minutes (please check your spam folder if not received). For questions or support, feel free to reply directly to the delivery email.',
    successBtn: 'Open My LifeOS',
    failedTitle: 'Checkout Issue',
    failedDefault: 'Network connection error. Please try again.',
    failedRetry: 'Try Again'
  },
  floatingBtn: {
    text: 'Get LifeOS',
    pricePrefix: '$89+',
    fullText: 'Get LifeOS',
    previewText: "Preview 'LifeOS'"
  }
}

export default en
