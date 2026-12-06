import {
  ActionMode,
  ArchaeologySettingMode,
  BiblicalCharacterId,
  CameraFraming,
  CustomEnvironmentProfile,
  EnvironmentId,
  EnvironmentPlanningDocument,
  FacialExpression,
  GatherableObjectKind,
  HistoricalAccuracyNote,
  HistoricalEra,
  PropType,
  ScenePlanningEntry,
  SceneRegionProfile,
  SkyMood,
  TimeOfDay,
  VegetationStyle,
  WaterFeatureType,
  WeatherType,
  WorldRegion,
} from '../types/animation';
import {
  ALL_WILDLIFE_SPECIES,
  getCompatibleSpeciesForScene,
  getSpeciesSpec,
  WildlifeSpecies,
} from './wildlifeCatalog';

export interface GlobalScriptContext {
  detectedPeriod: string;
  era: HistoricalEra;
  primaryRegion: WorldRegion;
  regionLabel: string;
  archaeologicalSite: string;
  climateSummary: string;
  baseBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>;
  vegetationStyle: VegetationStyle;
  waterFeature: WaterFeatureType;
  skyMood: SkyMood;
  soilTopOverride?: string;
  soilBottomOverride?: string;
  rockToneOverride?: string;
  evidenceOverview: string;
  documentedEvidenceBase: string[];
}

export interface SegmentEnvironmentAnalysis {
  environment: EnvironmentId;
  customProfile: CustomEnvironmentProfile;
  regionProfile: SceneRegionProfile;
  weather: WeatherType;
  weatherIntensity: number;
  timeOfDay: TimeOfDay;
  actionMode: ActionMode;
  expression: FacialExpression;
  prop: PropType;
  cameraFraming: CameraFraming;
  title: string;
  protagonistId: BiblicalCharacterId;
  supportingCharacters: BiblicalCharacterId[];
  targetObject: GatherableObjectKind;
  biblicalLocationLabel: string;
  scriptureReference: string;
  dramatizationLevel:
    | 'explicit_scripture'
    | 'historical_context'
    | 'creative_dramatization'
    | 'hypothetical_interpretation';
  planningEntry: Omit<ScenePlanningEntry, 'sceneNumber' | 'sceneId' | 'narration' | 'timeRangeLabel'>;
}

const REGION_LABELS: Record<WorldRegion, string> = {
  east_africa: 'East Africa (Rift Valley Highlands)',
  southern_africa: 'Southern Africa (Coastal & Arid Margins)',
  central_west_africa: 'Central & West Africa (Tropical Forest Basin)',
  north_africa_nile: 'North Africa (Nile Delta, Goshen & Sinai Margin)',
  middle_east: 'First-Century Judea, Galilee & Biblical Near East',
  europe: 'Eastern Mediterranean & Roman Provinces',
  central_north_asia: 'Eastern Steppe & Foothills',
  south_east_asia: 'South & East River Basins',
  south_america_andes: 'Andean Highlands',
  south_america_amazon: 'Lowland Rainforest Basin',
  north_america: 'Arid Plateaus & Woodlands',
  arctic: 'Northern Tundra',
};

function detectEraFromText(
  lower: string,
  fallback: HistoricalEra = 'ancient_historic'
): { era: HistoricalEra; periodLabel: string } {
  if (/(jesus|christ|nazareth|galilee|capernaum|bethlehem|cana|bethany|gethsemane|golgotha|calvary|upper room|last supper|passover|pharisee|pilate|herod|peter|john|judas|magdalene|lazarus|disciple|apostle|gospel|parable|synagogue|second temple|empty tomb|resurrection)/.test(lower)) {
    return { era: 'ancient_historic', periodLabel: 'First-Century Judea & Galilee (c. 4 BC – 33 AD)' };
  }
  if (/(paul|saul|damascus|antioch|corinth|ephesus|philippi|acts|church|revelation|patmos|epistle)/.test(lower)) {
    return { era: 'ancient_historic', periodLabel: 'First-Century Apostolic & Mediterranean Era (c. 33 – 95 AD)' };
  }
  if (/(moses|exodus|sinai|pharaoh|red sea|tabernacle|david|solomon|jericho|abraham|isaac|jacob|genesis|daniel|babylon|isaiah|elijah|jordan river)/.test(lower)) {
    return { era: 'ancient_historic', periodLabel: 'Old Testament / Ancient Near Eastern Biblical Era' };
  }

  const bpMatch = lower.match(/(\d{1,3}),?(\d{3})?\s*(?:years?\s*(?:ago|bp)|bp)\b/);
  if (bpMatch) {
    const rawNum = parseInt((bpMatch[1] || '') + (bpMatch[2] || ''), 10);
    if (!Number.isNaN(rawNum)) {
      if (rawNum >= 11700) {
        return { era: 'pleistocene_ice_age', periodLabel: `Late Pleistocene (~${rawNum.toLocaleString()} years ago)` };
      }
      if (rawNum >= 5500) {
        return { era: 'early_holocene', periodLabel: `Early Holocene (~${rawNum.toLocaleString()} years ago)` };
      }
      if (rawNum >= 2500) {
        return { era: 'neolithic_bronze', periodLabel: `Bronze Age (~${rawNum.toLocaleString()} years ago)` };
      }
      return { era: 'ancient_historic', periodLabel: `Ancient Biblical Era (~${rawNum.toLocaleString()} years ago)` };
    }
  }

  if (/(bronze age|canaan|patriarch|ur |mesopotamia|haran)/.test(lower)) {
    return { era: 'neolithic_bronze', periodLabel: 'Ancient Near Eastern Patriarchal / Bronze Age' };
  }

  return {
    era: fallback,
    periodLabel:
      fallback === 'neolithic_bronze'
        ? 'Ancient Near Eastern Biblical Era'
        : 'First-Century Judea & Galilee (Biblical Era)',
  };
}

function detectSiteAndRegion(lower: string): {
  region: WorldRegion;
  site: string;
  biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>;
  vegetationStyle: VegetationStyle;
  waterFeature: WaterFeatureType;
  skyMood: SkyMood;
  climateSummary: string;
  soilTopOverride?: string;
  soilBottomOverride?: string;
  rockToneOverride?: string;
  evidenceBase: string[];
} {
  // 0A. First-Century Sea of Galilee, Capernaum & Lakeside Ministry
  if (/(sea of galilee|capernaum|tiberias|bethsaida|gennesaret|magdala|fishing boat|fisher|cast.*net|storm on the lake|calm.*sea|walk.*water|lake shore)/.test(lower)) {
    return {
      region: 'middle_east',
      site: /(capernaum)/.test(lower)
        ? 'Capernaum Limestone Harbor & Sea of Galilee (1st Century)'
        : 'Sea of Galilee & Galilean Fishing Villages (1st Century)',
      biome: EnvironmentId.RIVER_VALLEY,
      vegetationStyle: 'mediterranean_olive',
      waterFeature: 'lake',
      skyMood: /(storm|wind|night)/.test(lower) ? 'overcast_mist' : 'golden_warm',
      climateSummary: 'Sunlit first-century Sea of Galilee basin rimmed by basalt & limestone villages, wooden fishing boats, reeds, and terraced hills',
      soilTopOverride: '#A88E65',
      soilBottomOverride: '#6D573B',
      rockToneOverride: '#756C63',
      evidenceBase: [
        'First-century Galilean boat construction (wood mortise-and-tenon hull) and basalt/limestone shore settlements',
        'Synchronized Gospel narratives of Galilee teaching, boat crossings, and lakeside calling',
      ],
    };
  }

  // 0B. First-Century Jerusalem, Second Temple, Upper Room, Gethsemane, Golgotha & Empty Tomb
  if (/(jerusalem|second temple|temple court|temple mount|sanhedrin|upper room|last supper|gethsemane|mount of olives|golgotha|calvary|via dolorosa|empty tomb|garden tomb|resurrection|pilate|caiaphas|passover)/.test(lower)) {
    const isWildernessHill = /(gethsemane|mount of olives|golgotha|calvary|hill|cross|crucif)/.test(lower);
    return {
      region: 'middle_east',
      site: /(gethsemane|mount of olives)/.test(lower)
        ? 'Garden of Gethsemane & Mount of Olives (1st Century Jerusalem)'
        : /(golgotha|calvary)/.test(lower)
          ? 'Golgotha Outside First-Century Jerusalem Walls'
          : /(empty tomb|resurrection)/.test(lower)
            ? 'Garden Tomb Outside Jerusalem (First-Century Rolling Stone Tomb)'
            : /(upper room|last supper)/.test(lower)
              ? 'First-Century Jerusalem Upper Room Terrace'
              : 'First-Century Jerusalem & Second Temple Precinct',
      biome: isWildernessHill ? EnvironmentId.ROCKY_WILDERNESS : EnvironmentId.GRASSLANDS,
      vegetationStyle: 'mediterranean_olive',
      waterFeature: 'none',
      skyMood: /(gethsemane|upper room|night)/.test(lower)
        ? 'firelight'
        : /(golgotha|dark)/.test(lower)
          ? 'dusk_cool'
          : 'golden_warm',
      climateSummary: 'Ancient Herodian limestone walls, colonnaded Temple courts, olive groves, and Judean hill stone terraces—strictly first-century historic architecture',
      soilTopOverride: '#B29972',
      soilBottomOverride: '#715D42',
      rockToneOverride: '#A79982',
      evidenceBase: [
        'First-century Herodian ashlar masonry, colonnade proportions, and rock-hewn rolling-stone tombs around Jerusalem',
        'First-century Judean olive-press terraces and domestic upper-story guest rooms',
      ],
    };
  }

  // 0C. Nazareth, Bethlehem, Cana, Bethany, Emmaus & Judean Hill Villages
  if (/(nazareth|bethlehem|cana|bethany|emmaus|samaria|sychar|well|synagogue|lazarus|martha|carpenter|galilee|judea)/.test(lower)) {
    return {
      region: 'middle_east',
      site: /(bethlehem)/.test(lower)
        ? 'First-Century Bethlehem Limestone Terraces & Courtyards'
        : /(bethany|lazarus)/.test(lower)
          ? 'Bethany Judean Village & Family Home (1st Century)'
          : /(cana)/.test(lower)
            ? 'Cana of Galilee Stone Courtyard (1st Century)'
            : 'First-Century Nazareth & Galilean Hill Village',
      biome: EnvironmentId.GRASSLANDS,
      vegetationStyle: 'mediterranean_olive',
      waterFeature: 'none',
      skyMood: 'golden_warm',
      climateSummary: 'Terraced Galilean and Judean limestone hills with mud-brick houses, stone wells, fig & olive trees, and clay jars',
      soilTopOverride: '#A88E65',
      soilBottomOverride: '#6D573B',
      rockToneOverride: '#9C8D79',
      evidenceBase: [
        'First-century Galilean courtyard homes, terraced cisterns, limestone synagogues, and olive orchards',
        'Canonical Gospel accounts and first-century Josephus / Judean historical context',
      ],
    };
  }

  // 0D. Jordan River, Jericho & Judean Wilderness Desert
  if (/(jordan river|baptis|john the baptist|judean wilderness|wilderness|temptation|jericho|good samaritan|forty days|desert of judea|sinai|exodus|red sea|dead sea)/.test(lower)) {
    const isRiver = /(jordan|baptis|river|red sea)/.test(lower);
    return {
      region: 'middle_east',
      site: isRiver ? 'First-Century Jordan River & Wilderness Banks' : 'Judean Wilderness Limestone Escarpments & Trails',
      biome: isRiver ? EnvironmentId.RIVER_VALLEY : EnvironmentId.DESERT,
      vegetationStyle: isRiver ? 'mediterranean_olive' : 'arid_scrub',
      waterFeature: isRiver ? 'river' : 'none',
      skyMood: 'golden_warm',
      climateSummary: isRiver
        ? 'Riparian reeds and sunlit willows along the Jordan valley framed by pale Judean desert hills'
        : 'Sun-scorched pale limestone cliffs, dry wadis, gravel footpaths, and arid desert scrubs of ancient Judea',
      soilTopOverride: '#B69A6B',
      soilBottomOverride: '#755E3F',
      rockToneOverride: '#A28B6D',
      evidenceBase: [
        'Rift-margin hydrology of the lower Jordan River and Judean wilderness canyons',
        'Scriptural narratives of wilderness fasting, baptism, and caravan roads between Jericho and Jerusalem',
      ],
    };
  }

  // 1. Peruvian Andes / Wilamaya Patjxa / Altiplano
  if (/(wilamaya|patjxa|peru|peruvian|andes|andean|altiplano|titicaca|puno|vicu|taruca|alpaca|llama)/.test(lower)) {
    const hasLake = /(titicaca|lake|lagoon|wetland|bofedal|marsh|shore)/.test(lower);
    return {
      region: 'south_america_andes',
      site: /(wilamaya|patjxa)/.test(lower)
        ? 'Wilamaya Patjxa, Puno Altiplano, Peruvian Andes (~3,925 m)'
        : 'Peruvian Andes High-Altitude Altiplano',
      biome: EnvironmentId.MOUNTAIN_LANDSCAPE,
      vegetationStyle: 'andean_puna',
      waterFeature: hasLake ? 'lake' : 'river',
      skyMood: 'high_altitude_crisp',
      climateSummary: 'Cool, dry high-altitude puna grassland with crisp thin mountain air and chilly shadows',
      soilTopOverride: '#6D654E',
      soilBottomOverride: '#3D3729',
      rockToneOverride: '#696662',
      evidenceBase: [
        'High-altitude puna steppe environmental context',
      ],
    };
  }

  // 2. Amazon Basin
  if (/(amazon|amazonian|orinoco|macaw|jaguar|anaconda|caiman)/.test(lower)) {
    return {
      region: 'south_america_amazon',
      site: 'Amazonian Riverine Rainforest Basin',
      biome: EnvironmentId.ANCIENT_FOREST,
      vegetationStyle: 'tropical_rainforest',
      waterFeature: 'river',
      skyMood: 'overcast_mist',
      climateSummary: 'Warm, humid lowland tropical canopy with misty river channels',
      soilTopOverride: '#4A4331',
      soilBottomOverride: '#2B241A',
      evidenceBase: ['Neotropical riverine forest ecology'],
    };
  }

  // 3. Ancient Egypt / Nile Valley (e.g. Flight to Egypt / Exodus / Goshen)
  if (/(egypt|nile|goshen|cairo|luxor|thebes|karnak|giza|nubia|kush|pharaoh|papyrus)/.test(lower)) {
    const isDesertMargin = /(desert|dune|wadi|sahara|pyramid|sands)/.test(lower) && !/(nile|river|papyrus|flood)/.test(lower);
    return {
      region: 'north_africa_nile',
      site: 'Ancient Nile Valley & Goshen Borders',
      biome: isDesertMargin ? EnvironmentId.DESERT : EnvironmentId.RIVER_VALLEY,
      vegetationStyle: 'nile_papyrus_palm',
      waterFeature: isDesertMargin ? 'none' : 'river',
      skyMood: 'golden_warm',
      climateSummary: 'Ancient Nile floodplain bordered by date palms, papyrus reedbeds, and limestone bluffs',
      soilTopOverride: '#9A7C52',
      soilBottomOverride: '#5B452C',
      rockToneOverride: '#9E8565',
      evidenceBase: [
        'Ancient Nile floodplain geography and biblical Egypt/Exodus itinerary context',
      ],
    };
  }

  // 4. Wider Biblical Near East / Babylon / Nineveh / Syria / Anatolia / Antioch / Corinth
  if (/(mesopotamia|tigris|euphrates|sumer|babylon|nineveh|assyria|levant|ur |haran|damascus|antioch|anatolia|persia|syria)/.test(lower)) {
    const isRiver = /(tigris|euphrates|river|canal|oasis|marsh)/.test(lower);
    return {
      region: 'middle_east',
      site: isRiver ? 'Euphrates & Tigris Ancient River Valleys' : 'Ancient Near Eastern & Syrian Plains',
      biome: isRiver ? EnvironmentId.RIVER_VALLEY : EnvironmentId.ROCKY_WILDERNESS,
      vegetationStyle: 'mediterranean_olive',
      waterFeature: isRiver ? 'river' : 'none',
      skyMood: 'golden_warm',
      climateSummary: 'Ancient Mediterranean and Mesopotamian mud-brick cities, river canals, olive groves, and limestone roads',
      soilTopOverride: '#937C58',
      soilBottomOverride: '#584832',
      rockToneOverride: '#8A7B6A',
      evidenceBase: [
        'Ancient Near Eastern historical geography and Mediterranean flora',
      ],
    };
  }

  // 5. Mediterranean / Roman Roads / Greece / Rome (Pauline journeys / Patmos)
  if (/\b(rome|roman|corinth|ephesus|athens|patmos|mediterranean|europe|philippi|galatia|macadonia)\b/.test(lower)) {
    const isCoast = /\b(island|patmos|harbor|sea|ship|coast)\b/.test(lower);
    return {
      region: 'europe',
      site: isCoast ? 'Eastern Mediterranean Island & Harbor (1st Century)' : 'First-Century Roman Provincial Stone Road',
      biome: isCoast ? EnvironmentId.ROCKY_WILDERNESS : EnvironmentId.GRASSLANDS,
      vegetationStyle: 'mediterranean_olive',
      waterFeature: isCoast ? 'coast' : 'none',
      skyMood: 'golden_warm',
      climateSummary: 'First-century Greco-Roman stone roads, coastal harbors, and sunlit olive hillsides',
      soilTopOverride: '#9D8A6B',
      soilBottomOverride: '#5C4F3B',
      evidenceBase: ['First-century Mediterranean Roman road and port geography'],
    };
  }

  // 6. Default REVELORA fallback: First-Century Judea & Galilee Countryside
  const isWoodland = /(grove|olive|garden|forest|woodland|trees)/.test(lower);
  const isRiver = /(river|stream|lake|shore|water|sea)/.test(lower);
  return {
    region: 'middle_east',
    site: 'First-Century Galilee & Judean Hill Country',
    biome: isRiver
      ? EnvironmentId.RIVER_VALLEY
      : isWoodland
        ? EnvironmentId.ANCIENT_FOREST
        : EnvironmentId.GRASSLANDS,
    vegetationStyle: 'mediterranean_olive',
    waterFeature: isRiver ? 'river' : 'none',
    skyMood: 'golden_warm',
    climateSummary: 'Sun-warmed first-century Judean & Galilean limestone hills dotted with ancient olive trees, fig groves, and village footpaths',
    soilTopOverride: '#A88E65',
    soilBottomOverride: '#6D573B',
    rockToneOverride: '#9B8C78',
    evidenceBase: [
      'First-century Galilean and Judean historical landscape reconstruction (villages, hills, olive & fig groves)',
    ],
  };
}

export function analyzeFullScriptContext(rawScript: string): GlobalScriptContext {
  const lower = rawScript.toLowerCase();
  const { era, periodLabel } = detectEraFromText(lower, 'ancient_historic');
  const siteInfo = detectSiteAndRegion(lower);

  return {
    detectedPeriod: periodLabel,
    era,
    primaryRegion: siteInfo.region,
    regionLabel: REGION_LABELS[siteInfo.region],
    archaeologicalSite: siteInfo.site,
    climateSummary: siteInfo.climateSummary,
    baseBiome: siteInfo.biome,
    vegetationStyle: siteInfo.vegetationStyle,
    waterFeature: siteInfo.waterFeature,
    skyMood: siteInfo.skyMood,
    soilTopOverride: siteInfo.soilTopOverride,
    soilBottomOverride: siteInfo.soilBottomOverride,
    rockToneOverride: siteInfo.rockToneOverride,
    evidenceOverview: siteInfo.evidenceBase.join('; '),
    documentedEvidenceBase: siteInfo.evidenceBase,
  };
}

function detectArchaeologySetting(lower: string): ArchaeologySettingMode {
  if (/(tomb|burial|grave|sepulchre|golgotha|rolled.*stone|linen)/.test(lower)) {
    return 'burial_reconstruction';
  }
  if (/(village|nazareth|capernaum|bethany|cana|bethlehem|jerusalem|temple|synagogue|upper room|market|house|courtyard|feast)/.test(lower)) {
    return 'settlement_daily';
  }
  return 'prehistoric_living';
}

function resolveSegmentSkyAndWeather(
  lower: string,
  segIdx: number,
  totalSegs: number,
  biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  baseMood: SkyMood,
  settingMode: ArchaeologySettingMode,
  globalRegion: WorldRegion
): {
  skyMood: SkyMood;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  weatherIntensity: number;
  lightingLabel: string;
} {
  // Explicit lighting cues in narration ALWAYS win
  if (/(night|campfire|torch|hearth|firelight|flickering ember|darkness)/.test(lower)) {
    return {
      skyMood: 'firelight',
      timeOfDay: TimeOfDay.FIRELIGHT,
      weather: WeatherType.CLEAR,
      weatherIntensity: 0.1,
      lightingLabel: 'Warm hearth firelight beneath a deep twilight sky',
    };
  }
  if (/(dawn|sunrise|first light|early morning|breaking day|morning mist)/.test(lower)) {
    return {
      skyMood: 'dawn_cool',
      timeOfDay: TimeOfDay.DAWN,
      weather: /(mist|fog|cool)/.test(lower) ? WeatherType.MIST : WeatherType.CLEAR,
      weatherIntensity: 0.28,
      lightingLabel: 'Crisp pale dawn breaking with soft horizon mist',
    };
  }
  if (/(dusk|twilight|evening|fading light|shadows lengthen)/.test(lower)) {
    return {
      skyMood: 'dusk_cool',
      timeOfDay: TimeOfDay.DUSK,
      weather: WeatherType.CLEAR,
      weatherIntensity: 0.14,
      lightingLabel: 'Cool indigo dusk settling across the landscape',
    };
  }
  if (/(sunset|amber sky|golden hour|sun dips low)/.test(lower)) {
    return {
      skyMood: 'golden_warm',
      timeOfDay: TimeOfDay.GOLDEN_HOUR,
      weather: biome === EnvironmentId.AFRICAN_SAVANNA ? WeatherType.DUST : WeatherType.CLEAR,
      weatherIntensity: 0.24,
      lightingLabel: 'Low late-afternoon golden sun casting long shadows',
    };
  }

  // Regional and scene-type defaults (avoiding orange sunsets outside savannah/Nile golden moments)
  let skyMood: SkyMood = baseMood;
  let timeOfDay: TimeOfDay = TimeOfDay.DAYLIGHT;

  if (settingMode === 'modern_excavation') {
    skyMood = globalRegion === 'south_america_andes' ? 'high_altitude_crisp' : 'cool_daylight';
    timeOfDay = TimeOfDay.DAYLIGHT;
  } else if (globalRegion === 'south_america_andes') {
    skyMood = segIdx === totalSegs - 1 && totalSegs > 2 ? 'dawn_cool' : 'high_altitude_crisp';
    timeOfDay = segIdx === totalSegs - 1 && totalSegs > 2 ? TimeOfDay.DAWN : TimeOfDay.DAYLIGHT;
  } else if (biome === EnvironmentId.SNOWY_LANDSCAPE || globalRegion === 'arctic') {
    skyMood = 'cool_daylight';
    timeOfDay = TimeOfDay.DAYLIGHT;
  } else if (biome === EnvironmentId.ANCIENT_FOREST) {
    skyMood = 'overcast_mist';
    timeOfDay = TimeOfDay.DAYLIGHT;
  } else if (biome === EnvironmentId.RIVER_VALLEY) {
    skyMood = segIdx % 3 === 1 ? 'dawn_cool' : 'cool_daylight';
    timeOfDay = segIdx % 3 === 1 ? TimeOfDay.DAWN : TimeOfDay.DAYLIGHT;
  } else if (biome === EnvironmentId.AFRICAN_SAVANNA) {
    const cycle: [SkyMood, TimeOfDay][] = [
      ['dawn_cool', TimeOfDay.DAWN],
      ['cool_daylight', TimeOfDay.DAYLIGHT],
      ['golden_warm', TimeOfDay.GOLDEN_HOUR],
      ['dusk_cool', TimeOfDay.DUSK],
    ];
    const picked = cycle[segIdx % cycle.length];
    skyMood = picked[0];
    timeOfDay = picked[1];
  } else if (segIdx % 3 === 2) {
    skyMood = 'dawn_cool';
    timeOfDay = TimeOfDay.DAWN;
  } else {
    skyMood = baseMood === 'golden_warm' ? 'cool_daylight' : baseMood;
    timeOfDay = TimeOfDay.DAYLIGHT;
  }

  let weather: WeatherType = WeatherType.CLEAR;
  let weatherIntensity = 0.12;
  if (biome === EnvironmentId.SNOWY_LANDSCAPE || /\b(snow|blizzard|flurry|frost|hail)\b/.test(lower)) {
    weather = WeatherType.SNOW;
    weatherIntensity = /\b(blizzard|storm)\b/.test(lower) ? 0.58 : 0.36;
  } else if (/\b(rain|monsoon|downpour|drizzle)\b/.test(lower)) {
    weather = WeatherType.RAIN;
    weatherIntensity = 0.44;
  } else if (/\b(mist|fog|cloud|humid|cool air|altitude)\b/.test(lower) || skyMood === 'overcast_mist') {
    weather = WeatherType.MIST;
    weatherIntensity = 0.32;
  } else if (biome === EnvironmentId.DESERT || /\b(dust|dry wind|sandstorm)\b/.test(lower)) {
    weather = WeatherType.DUST;
    weatherIntensity = 0.34;
  }

  const lightingLabelMap: Record<SkyMood, string> = {
    default: 'Natural ambient documentary daylight',
    high_altitude_crisp: 'Crisp clear high-altitude daylight with cool mountain shadows',
    overcast_mist: 'Soft diffused overcast light filtering through cool mist',
    cool_daylight: 'Balanced pale northern/temperate daylight with clean contrast',
    dawn_cool: 'Fresh early dawn light with cool horizon haze',
    golden_warm: 'Warm late-afternoon sun low above the ridge',
    dusk_cool: 'Cool twilight blue settling across distant ridges',
    firelight: 'Warm flickering hearth firelight against deep evening blue',
  };

  return {
    skyMood,
    timeOfDay,
    weather,
    weatherIntensity,
    lightingLabel: `${lightingLabelMap[skyMood]}${weather !== WeatherType.CLEAR ? ` (${weather} atmosphere)` : ''}`,
  };
}

export function detectBiblicalShotDetails(lower: string): {
  protagonistId: BiblicalCharacterId;
  supportingCharacters: BiblicalCharacterId[];
  targetObject: GatherableObjectKind;
  biblicalLocationLabel: string;
  scriptureReference: string;
  dramatizationLevel:
    | 'explicit_scripture'
    | 'historical_context'
    | 'creative_dramatization'
    | 'hypothetical_interpretation';
} {
  const supporting: BiblicalCharacterId[] = [];
  if (/\b(peter|simon peter|cephas)\b/.test(lower)) supporting.push('peter');
  if (/\b(john|beloved disciple)\b/.test(lower) && !/\bjohns?\b.*baptist/.test(lower)) supporting.push('john');
  if (/\b(judas|iscariot|betray|thirty pieces)\b/.test(lower)) supporting.push('judas');
  if (/\b(mary magdalene|magdalene)\b/.test(lower)) supporting.push('mary_magdalene');
  if (/\b(mother of jesus|virgin mary|mary his mother)\b/.test(lower)) supporting.push('mary_mother');
  if (/\b(martha)\b/.test(lower)) supporting.push('martha');
  if (/\b(lazarus)\b/.test(lower)) supporting.push('lazarus');
  if (/\b(roman|centurion|soldier|pilate|guard|cohort|spear|cross)\b/.test(lower)) supporting.push('roman_soldier');
  if (/\b(pharisee|scribe|sadducee|priest|sanhedrin|elders|rabbi)\b/.test(lower)) supporting.push('pharisee');
  if (/\b(crowd|multitude|villager|neighbor|wedding|shepherd|five thousand)\b/.test(lower)) supporting.push('villager');

  if (supporting.length === 0 && /\b(disciple|disciples|apostle|apostles|twelve|brethren)\b/.test(lower)) {
    supporting.push('peter', 'john');
  }
  if (supporting.length === 0 && /\b(mary)\b/.test(lower)) {
    supporting.push('mary_magdalene');
  }

  let targetObject: GatherableObjectKind = 'none';
  let biblicalLocationLabel = 'First-Century Galilee Countryside';
  let scriptureReference = 'Gospel Narrative';
  if (/(upper room|last supper|passover meal|break bread|cup of the covenant)/.test(lower)) {
    targetObject = 'upper_room';
    biblicalLocationLabel = 'Jerusalem Upper Room';
    scriptureReference = 'Luke 22:7–20';
  } else if (/(gethsemane|mount of olives|agony|cup pass from me|prayed in the olive)/.test(lower)) {
    targetObject = 'gethsemane_grove';
    biblicalLocationLabel = 'Garden of Gethsemane';
    scriptureReference = 'Matthew 26:36–46';
  } else if (/(golgotha|calvary|crucif|bear.*cross|via dolorosa|place of the skull)/.test(lower)) {
    targetObject = 'golgotha_hill';
    biblicalLocationLabel = 'Golgotha Outside Jerusalem';
    scriptureReference = 'John 19:17–30';
  } else if (/(empty tomb|rolled.*stone|risen|resurrection|first day of the week|sepulchre)/.test(lower)) {
    targetObject = 'empty_tomb';
    biblicalLocationLabel = 'Garden Tomb Outside Jerusalem';
    scriptureReference = 'John 20:1–18';
  } else if (/(second temple|temple court|temple|cleansed the temple|money changers|jerusalem gate)/.test(lower)) {
    targetObject = 'jerusalem_temple';
    biblicalLocationLabel = 'Second Temple Courtyard, Jerusalem';
    scriptureReference = 'Mark 11:15–19';
  } else if (/(sea of galilee|capernaum.*boat|fishing boat|storm.*lake|cast.*net|walked on the water|five loaves|shore of galilee)/.test(lower)) {
    targetObject = 'galilee_boats';
    biblicalLocationLabel = 'Shores of the Sea of Galilee';
    scriptureReference = 'Luke 5:1–11';
  } else if (/(synagogue|unrolled the scroll|read from isaiah|teach.*capernaum)/.test(lower)) {
    targetObject = 'synagogue_hall';
    biblicalLocationLabel = 'First-Century Galilean Synagogue';
    scriptureReference = 'Luke 4:16–22';
  } else if (/(bethany|lazarus|martha|mary.*anoint)/.test(lower)) {
    targetObject = 'bethany_house';
    biblicalLocationLabel = 'Village of Bethany';
    scriptureReference = 'John 11:1–44';
  } else if (/(jordan river|john the baptist|baptism|baptized)/.test(lower)) {
    targetObject = 'jordan_river';
    biblicalLocationLabel = 'Jordan River Banks';
    scriptureReference = 'Matthew 3:13–17';
  } else if (/(capernaum|peter.*house|paralyzed|rooftop)/.test(lower)) {
    targetObject = 'capernaum_village';
    biblicalLocationLabel = 'Capernaum Courtyard Village';
    scriptureReference = 'Mark 2:1–12';
  } else if (/(nazareth|bethlehem|cana|village|courtyard|well|street)/.test(lower)) {
    targetObject = 'nazareth_village';
    biblicalLocationLabel = /(bethlehem)/.test(lower)
      ? 'Bethlehem Village'
      : /(cana)/.test(lower)
        ? 'Cana of Galilee'
        : 'Nazareth Village';
    scriptureReference = /(bethlehem)/.test(lower) ? 'Luke 2:1–20' : 'Luke 4:16–30';
  }

  const dramatizationLevel = /(explicit|scripture|said|spoke|command|healed|wept|prayed|broke bread|entered|rose)/.test(lower)
    ? 'explicit_scripture'
    : /(probably|perhaps|imagine|likely|custom|tradition|historian|archaeolog)/.test(lower)
      ? 'historical_context'
      : 'creative_dramatization';

  return {
    protagonistId: 'jesus',
    supportingCharacters: supporting.slice(0, 4),
    targetObject,
    biblicalLocationLabel,
    scriptureReference,
    dramatizationLevel,
  };
}

function chooseSegmentCharacterActivity(
  lower: string,
  segIdx: number,
  totalSegs: number,
  prevAction: ActionMode | null,
  settingMode: ArchaeologySettingMode,
  biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>
): {
  actionMode: ActionMode;
  expression: FacialExpression;
  prop: PropType;
  cameraFraming: CameraFraming;
  activityLabel: string;
  cameraLabel: string;
} {
  if (prevAction === ActionMode.SIT_ROCK || prevAction === ActionMode.REST_TREE) {
    return {
      actionMode: ActionMode.STAND_UP_RESUME,
      expression: FacialExpression.CONFIDENT,
      prop: /(shepherd|staff|flock|wilderness)/.test(lower) ? PropType.SHEPHERD_STAFF : PropType.NONE,
      cameraFraming: 'gentle_tracking',
      activityLabel: 'Rises gently and resumes the journey along the Judean footpath',
      cameraLabel: 'Gentle medium-wide lateral tracking shot',
    };
  }

  const prop: PropType =
    /(scroll|scripture|isaiah|read|law|torah|synagogue)/.test(lower)
      ? PropType.SCROLL
      : /(bread|loaf|loaves|passover|supper|upper room|feed|multitude)/.test(lower)
        ? PropType.BREAD_LOAF
        : /(fishing|net|boat|cast)/.test(lower)
          ? PropType.FISHING_NET
          : /(water|well|cana|jar|wine|pour)/.test(lower)
            ? PropType.CLAY_JAR
            : /(lamp|night|vigil|upper room|lantern)/.test(lower)
              ? PropType.OIL_LAMP
              : /(olive|gethsemane|palm|triumph|peace)/.test(lower)
                ? PropType.OLIVE_BRANCH
                : /(shepherd|staff|flock|forty days|wilderness|journey)/.test(lower)
                  ? PropType.SHEPHERD_STAFF
                  : PropType.NONE;

  if (settingMode === 'burial_reconstruction') {
    const isResurrection = /(risen|empty tomb|rolled away|first day|angel|alive)/.test(lower);
    return {
      actionMode: ActionMode.STOP_OBSERVE,
      expression: isResurrection ? FacialExpression.RELIEVED : FacialExpression.SAD,
      prop: PropType.NONE,
      cameraFraming: isResurrection ? 'pull_back_reveal' : 'closer_character',
      activityLabel: isResurrection
        ? 'Stands in serene sunrise stillness outside the opened garden tomb'
        : 'Stands with deep compassion near the rock-hewn Judean hillside',
      cameraLabel: isResurrection ? 'Sunrise reveal opening from close figure to empty tomb' : 'Quiet medium close framing',
    };
  }

  if (/(pray|gethsemane|kneel|agon|weep|wept|sorrow|father|thy will)/.test(lower)) {
    return {
      actionMode: ActionMode.LOOK_THOUGHTFUL,
      expression: /(wept|sorrow|agon|cup)/.test(lower) ? FacialExpression.SAD : FacialExpression.THOUGHTFUL,
      prop: /(olive|gethsemane)/.test(lower) ? PropType.OLIVE_BRANCH : PropType.NONE,
      cameraFraming: 'slow_zoom',
      activityLabel: 'Pauses in quiet prayer beneath ancient gnarled olive branches',
      cameraLabel: 'Slow contemplative zoom framing gesture and expression',
    };
  }

  if (/(preach|teach|parable|sermon|blessed|crowd|synagogue|proclaim|spoke|said to them)/.test(lower)) {
    return {
      actionMode: ActionMode.STOP_OBSERVE,
      expression: FacialExpression.CONFIDENT,
      prop: /(scroll|synagogue)/.test(lower) ? PropType.SCROLL : prop,
      cameraFraming: segIdx % 2 === 0 ? 'closer_character' : 'wide_scale',
      activityLabel: 'Pauses to teach with calm authority while disciples and villagers listen',
      cameraLabel: 'Balanced medium-wide two-shot capturing speaker and audience',
    };
  }

  if (/(heal|compassion|touch|blind|leper|lazarus|forgive|child|children|welcome)/.test(lower)) {
    return {
      actionMode: ActionMode.STOP_OBSERVE,
      expression: FacialExpression.HAPPY,
      prop: PropType.NONE,
      cameraFraming: 'closer_character',
      activityLabel: 'Turns warmly toward companions and villagers in healing compassion',
      cameraLabel: 'Warm medium close-up focused on gesture and facial warmth',
    };
  }

  if (/(boat|sea of galilee|storm|waves|fish|net|jordan|water|cross the sea)/.test(lower)) {
    return {
      actionMode: ActionMode.OBSERVE_WILDLIFE,
      expression: /(storm|fear)/.test(lower) ? FacialExpression.DETERMINED : FacialExpression.CONFIDENT,
      prop,
      cameraFraming: 'wide_establishing',
      activityLabel: 'Stands beside the water horizon as wooden fishing boats and birds cross the shore',
      cameraLabel: 'Wide atmospheric waterside composition',
    };
  }

  if (/(wilderness|desert|fast|forty days|horizon|mount|hillside|galilee|road to jerusalem|journey)/.test(lower)) {
    return {
      actionMode: segIdx === 0 ? ActionMode.WALK_SLOW : ActionMode.LOOK_HORIZON,
      expression: FacialExpression.DETERMINED,
      prop,
      cameraFraming: 'wide_establishing',
      activityLabel:
        segIdx === 0
          ? 'Walks steadily along the sunlit Galilean limestone path'
          : 'Pauses upon an overlook looking toward Jerusalem or the Galilean hills',
      cameraLabel: 'Grand wide establishing shot emphasizing ancient landscape depth',
    };
  }

  if (/(rest|weary|sit|well|evening|upper room|supper|feast|courtyard)/.test(lower)) {
    const hasTrees = biome === EnvironmentId.ANCIENT_FOREST || biome === EnvironmentId.RIVER_VALLEY;
    return {
      actionMode: hasTrees && segIdx % 2 === 1 ? ActionMode.REST_TREE : ActionMode.SIT_ROCK,
      expression: FacialExpression.THOUGHTFUL,
      prop,
      cameraFraming: 'closer_character',
      activityLabel: 'Rests beside weathered limestone or olive shade in quiet conversation',
      cameraLabel: 'Intimate medium framing highlighting peaceful stillness',
    };
  }

  const defaultFramings: CameraFraming[] = [
    'wide_establishing',
    'gentle_tracking',
    'wide_scale',
    'closer_character',
  ];
  const framing = defaultFramings[segIdx % defaultFramings.length];
  return {
    actionMode: segIdx === 0 || segIdx === totalSegs - 1 ? ActionMode.WALK_SLOW : ActionMode.WALK_LOOK_AROUND,
    expression: segIdx % 2 === 0 ? FacialExpression.DETERMINED : FacialExpression.CURIOUS,
    prop,
    cameraFraming: framing,
    activityLabel:
      segIdx === 0
        ? 'Walks calmly along the ancient stone road of first-century Galilee'
        : 'Walks with steady presence alongside disciples observing villages and hills',
    cameraLabel:
      framing === 'wide_establishing'
        ? 'Wide establishing historical landscape view'
        : framing === 'gentle_tracking'
          ? 'Smooth side tracking shot matching walking stride'
          : framing === 'wide_scale'
            ? 'Wide cinematic composition showing stone architecture and horizon'
            : 'Closer character framing capturing expression and posture',
  };
}

function buildHumanReadableSpeciesList(
  speciesIds: WildlifeSpecies[],
  settingMode: ArchaeologySettingMode
): string[] {
  const ordered =
    settingMode === 'modern_excavation'
      ? speciesIds.filter((id) => {
          const s = getSpeciesSpec(id);
          return s.category === 'bird' || s.category === 'small_mammal' || s.category === 'ungulate' || s.category === 'insect';
        })
      : speciesIds;
  const pick = (ordered.length >= 3 ? ordered : speciesIds).slice(0, 6);
  return pick.map((id) => getSpeciesSpec(id).label);
}

function selectSegmentCompatibleSpecies(
  biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  region: WorldRegion,
  era: HistoricalEra,
  timeOfDay: TimeOfDay,
  waterFeature: WaterFeatureType,
  lower: string,
  settingMode: ArchaeologySettingMode
): WildlifeSpecies[] {
  const hasRiver = waterFeature !== 'none';
  let compatible = getCompatibleSpeciesForScene({
    biome,
    region,
    era,
    timeOfDay,
    hasRiver,
    customDesc: lower,
  });

  if (compatible.length === 0) {
    compatible = getCompatibleSpeciesForScene({
      biome,
      region,
      era,
      timeOfDay,
      hasRiver: true,
    });
  }

  // If script explicitly names native animals compatible with region, boost them to the front
  const explicitlyNamed: WildlifeSpecies[] = [];
  for (const spec of compatible) {
    const tokens = [
      spec.id.replace(/_/g, ' '),
      spec.label.toLowerCase(),
    ];
    if (spec.id === 'vicuna') tokens.push('vicuña', 'camelid', 'guanaco');
    if (spec.id === 'taruca') tokens.push('deer', 'andean deer', 'taruca');
    if (spec.id === 'mammoth') tokens.push('mammoth', 'woolly');
    if (spec.id === 'reindeer') tokens.push('reindeer', 'caribou');
    if (spec.id === 'andean_condor') tokens.push('condor');
    if (tokens.some((tok) => lower.includes(tok))) {
      explicitlyNamed.push(spec.id);
    }
  }

  // Filter out dangerous large predators from modern excavation sites
  const filtered =
    settingMode === 'modern_excavation'
      ? compatible.filter((s) => s.category !== 'predator' && !s.isMegafauna)
      : compatible;

  const baseList = (filtered.length >= 3 ? filtered : compatible).map((s) => s.id);
  const merged = Array.from(new Set([...explicitlyNamed, ...baseList]));
  // Keep focused ecological roster (up to 16 native species) so simulation stays authentic
  return merged.slice(0, 16);
}

export function analyzeSegmentEnvironment(params: {
  text: string;
  segIdx: number;
  totalSegments: number;
  globalCtx: GlobalScriptContext;
  prevAction: ActionMode | null;
  prevRegion: WorldRegion | null;
  prevBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> | null;
}): SegmentEnvironmentAnalysis {
  const { text, segIdx, totalSegments, globalCtx, prevAction, prevRegion, prevBiome } = params;
  const lower = text.toLowerCase();

  // Check if this segment explicitly signals a regional/site shift away from globalCtx
  const explicitSiteOverride =
    /(sea of galilee|capernaum|nazareth|bethlehem|cana|bethany|jerusalem|temple|upper room|gethsemane|golgotha|empty tomb|jordan river|judean wilderness|egypt|nile|babylon|damascus|rome|corinth|patmos)/.test(
      lower
    );

  const localSite = explicitSiteOverride ? detectSiteAndRegion(lower) : null;
  const region: WorldRegion = localSite?.region ?? globalCtx.primaryRegion;
  const localEraCheck = detectEraFromText(lower, globalCtx.era);
  const settingMode = detectArchaeologySetting(lower);
  const era: HistoricalEra = localEraCheck.era;

  // Determine habitat transitions inside the inherited region
  let biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> =
    localSite?.biome ?? globalCtx.baseBiome;
  let waterFeature: WaterFeatureType = localSite?.waterFeature ?? globalCtx.waterFeature;
  let vegetationStyle: VegetationStyle = localSite?.vegetationStyle ?? globalCtx.vegetationStyle;

  if (/\b(sea of galilee|jordan|lake|shore|shores|river|stream|brook|nile|bank)s?\b/.test(lower)) {
    biome = EnvironmentId.RIVER_VALLEY;
    waterFeature = /\b(sea of galilee|lake|tiberias|gennesaret)\b/.test(lower) ? 'lake' : 'river';
  } else if (/\b(coast|ocean|harbor|island|patmos|beach)s?\b/.test(lower)) {
    biome = EnvironmentId.ROCKY_WILDERNESS;
    waterFeature = 'coast';
  } else if (/\b(tomb|cave|upper room|synagogue|courtyard|house|shelter|hearth)s?\b/.test(lower)) {
    biome = EnvironmentId.GRASSLANDS;
    waterFeature = 'none';
  } else if (/\b(olive|grove|garden|gethsemane|woods|orchard)s?\b/.test(lower)) {
    biome = EnvironmentId.ANCIENT_FOREST;
    vegetationStyle = 'mediterranean_olive';
  } else if (/\b(wilderness|desert|dune|sinai|arid|wadi|judean wilderness)\b/.test(lower)) {
    biome = EnvironmentId.DESERT;
    vegetationStyle = 'arid_scrub';
    waterFeature = 'none';
  } else if (/\b(mountain|mount|hill|ridge|pass|galilee hills|mount of olives)\b/.test(lower)) {
    biome = EnvironmentId.MOUNTAIN_LANDSCAPE;
  } else if (/\b(snow|frost|winter)\b/.test(lower)) {
    biome = EnvironmentId.SNOWY_LANDSCAPE;
    vegetationStyle = 'boreal_conifer';
  } else if (/\b(village|nazareth|capernaum|bethany|bethlehem|jerusalem|temple|field|meadow|road)\b/.test(lower)) {
    biome = EnvironmentId.GRASSLANDS;
  }

  const lighting = resolveSegmentSkyAndWeather(
    lower,
    segIdx,
    totalSegments,
    biome,
    localSite?.skyMood ?? globalCtx.skyMood,
    settingMode,
    region
  );

  const allowedSpecies = selectSegmentCompatibleSpecies(
    biome,
    region,
    era,
    lighting.timeOfDay,
    waterFeature,
    lower,
    settingMode
  );

  const regionProfile: SceneRegionProfile = {
    region,
    era,
    vegetationStyle,
    waterFeature,
    skyMood: lighting.skyMood,
    archaeologyMode: settingMode,
    soilTopOverride: localSite?.soilTopOverride ?? globalCtx.soilTopOverride,
    soilBottomOverride: localSite?.soilBottomOverride ?? globalCtx.soilBottomOverride,
    rockToneOverride: localSite?.rockToneOverride ?? globalCtx.rockToneOverride,
    allowedSpecies,
    climateSummary: localSite?.climateSummary ?? globalCtx.climateSummary,
  };

  const hasRiver = waterFeature !== 'none';
  const hasSnow = biome === EnvironmentId.SNOWY_LANDSCAPE || /\b(snow|frost)\b/.test(lower);
  const hasMountains =
    biome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    biome === EnvironmentId.SNOWY_LANDSCAPE ||
    /\b(mountain|mount|hill|ridge|golgotha|olives)\b/.test(lower);
  const hasCave = false;
  const hasCampfire =
    lighting.timeOfDay === TimeOfDay.FIRELIGHT ||
    /\b(fire|hearth|brazier|courtyard fire|lamp)\b/.test(lower);
  const hasTrees =
    vegetationStyle !== 'arid_scrub' &&
    biome !== EnvironmentId.DESERT;

  const siteTitle = localSite?.site ?? globalCtx.archaeologicalSite;
  const customProfile: CustomEnvironmentProfile = {
    baseBiome: biome,
    hasRiver,
    hasTrees,
    hasSnow,
    hasDunes: biome === EnvironmentId.DESERT,
    hasMountains,
    hasCave,
    hasCampfire,
    label: siteTitle,
    regionProfile,
  };

  const act = chooseSegmentCharacterActivity(
    lower,
    segIdx,
    totalSegments,
    prevAction,
    settingMode,
    biome
  );
  const biblical = detectBiblicalShotDetails(lower);

  const selectedSpeciesNames = buildHumanReadableSpeciesList(allowedSpecies, settingMode);

  const terrainDescMap: Record<VegetationStyle, string> = {
    andean_puna: 'High-altitude stone terraces and bunchgrass slopes',
    nile_papyrus_palm: 'Alluvial riverbanks lined with tall papyrus reeds, date palms, and sandstone bluffs',
    mediterranean_olive: 'Terraced Judean & Galilean limestone hills with gnarled olive trees, fig boughs, and stony village footpaths',
    temperate_broadleaf: 'Oak, sycamore, and river willow groves over terraced footpaths',
    boreal_conifer: 'High cedar and cypress mountain ridges with stone paths',
    tropical_rainforest: 'Lush riverine groves and broad shade canopies',
    steppe_grass: 'Open pastoral hillsides, limestone ledges, and wheat fields',
    arid_scrub: 'Sun-baked pale Judean wilderness ridges, gravel wadis, and sparse desert scrub',
    acacia: 'Arid frontier acacia and thorny desert washes',
  };

  const waterNote =
    waterFeature === 'lake'
      ? 'Bordered by the tranquil shoreline of the Sea of Galilee.'
      : waterFeature === 'river'
        ? 'Traversed by the flowing banks of the Jordan Valley.'
        : waterFeature === 'wetland'
          ? 'Dotted with seasonal marsh reeds.'
          : waterFeature === 'coast'
            ? 'Overlooking eastern Mediterranean waters.'
            : '';

  const transitionText =
    segIdx === 0
      ? `Establishes initial historical setting at ${siteTitle}.`
      : prevRegion && prevRegion !== region
        ? `Geographic transition from ${REGION_LABELS[prevRegion]} into ${REGION_LABELS[region]}.`
        : prevBiome && prevBiome !== biome
          ? `Environmental transition into ${biblical.biblicalLocationLabel}.`
          : `Maintains continuous first-century ${biblical.biblicalLocationLabel} atmosphere.`;

  const accuracyNotes: HistoricalAccuracyNote = {
    tier:
      biblical.dramatizationLevel === 'explicit_scripture'
        ? 'A_documented_evidence'
        : 'B_scientific_reconstruction',
    documentedEvidence: [...globalCtx.documentedEvidenceBase],
    reconstructionNotes: [
      `First-century Near Eastern flora (${vegetationStyle.replace(/_/g, ' ')}) and regional wildlife (${selectedSpeciesNames.slice(0, 3).join(', ')}) aligned with ${biblical.biblicalLocationLabel}.`,
    ],
    artisticInterpretation: [
      `Camera framing (${act.cameraLabel.toLowerCase()}) and character movement convey reverence and narrative clarity while preserving exact Jesus visual consistency.`,
    ],
  };

  const animalBehaviorDesc = `Calm ambient regional birds and pastoral fauna (${selectedSpeciesNames.slice(0, 3).join(', ')}) naturally inhabiting first-century ${REGION_LABELS[region]}.`;

  const visualPrompt = `${lighting.lightingLabel}. ${terrainDescMap[vegetationStyle]} ${waterNote} Location: ${biblical.biblicalLocationLabel}, ${localEraCheck.periodLabel}. Hand-drawn crisp-ink cartoon Bible storytelling style.`;
  const animationPrompt = `${act.cameraLabel}. Jesus ${act.activityLabel.toLowerCase()}.`;

  const envLabel = `${biblical.biblicalLocationLabel} (${siteTitle})`;

  return {
    environment: EnvironmentId.CUSTOM_ENVIRONMENT,
    customProfile,
    regionProfile,
    weather: lighting.weather,
    weatherIntensity: lighting.weatherIntensity,
    timeOfDay: lighting.timeOfDay,
    actionMode: act.actionMode,
    expression: act.expression,
    prop: act.prop,
    cameraFraming: act.cameraFraming,
    title: biblical.biblicalLocationLabel || siteTitle,
    protagonistId: biblical.protagonistId,
    supportingCharacters: biblical.supportingCharacters,
    targetObject: biblical.targetObject,
    biblicalLocationLabel: biblical.biblicalLocationLabel,
    scriptureReference: biblical.scriptureReference,
    dramatizationLevel: biblical.dramatizationLevel,
    planningEntry: {
      historicalPeriod: localEraCheck.periodLabel,
      geographicLocation: `${biblical.biblicalLocationLabel} — ${REGION_LABELS[region]}`,
      selectedEnvironment: envLabel,
      terrainAndVegetation: `${terrainDescMap[vegetationStyle]}${waterNote ? ` ${waterNote}` : ''}`,
      selectedAnimalSpecies: selectedSpeciesNames,
      animalBehaviors: animalBehaviorDesc,
      weatherAndLighting: lighting.lightingLabel,
      mainCharacterActivity: act.activityLabel,
      cameraComposition: act.cameraLabel,
      environmentalTransition: transitionText,
      historicalAccuracyNotes: accuracyNotes,
      reasonForSelection: `Script cues map faithfully to ${biblical.biblicalLocationLabel} (${biblical.scriptureReference}).`,
      visualPrompt,
      animationPrompt,
      settingContext: settingMode,
      worldRegion: region,
      historicalEra: era,
      biblicalReference: biblical.scriptureReference,
      dramatizationLevel: biblical.dramatizationLevel,
    },
  };
}

export function formatTimeRange(startSec: number, endSec: number): string {
  const fmt = (sec: number) => {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };
  return `${fmt(startSec)} – ${fmt(endSec)}`;
}

export function buildPlanningDocumentFromEntries(params: {
  globalCtx: GlobalScriptContext;
  entries: ScenePlanningEntry[];
  source?: 'script_engine' | 'gemini_ai';
}): EnvironmentPlanningDocument {
  const { globalCtx, entries, source = 'script_engine' } = params;
  const keyTransitions = Array.from(
    new Set(entries.map((e) => e.environmentalTransition))
  ).slice(0, 6);

  return {
    summary: {
      detectedPeriod: globalCtx.detectedPeriod,
      primaryRegion: globalCtx.regionLabel,
      archaeologicalSite: globalCtx.archaeologicalSite,
      climateSummary: globalCtx.climateSummary,
      keyTransitions,
      evidenceOverview: globalCtx.evidenceOverview,
      analysisSource: source,
    },
    scenes: entries,
    generatedAtIso: new Date().toISOString(),
  };
}

export function validateSpeciesId(nameOrId: string, region: WorldRegion, era: HistoricalEra): WildlifeSpecies | null {
  const clean = nameOrId.toLowerCase().trim().replace(/\s+/g, '_');
  const direct = ALL_WILDLIFE_SPECIES.find(
    (s) =>
      s.id === clean ||
      s.label.toLowerCase() === nameOrId.toLowerCase().trim()
  );
  if (direct && direct.regions.includes(region) && direct.eras.includes(era)) {
    return direct.id;
  }
  const fuzzy = ALL_WILDLIFE_SPECIES.find(
    (s) =>
      s.regions.includes(region) &&
      s.eras.includes(era) &&
      (s.label.toLowerCase().includes(nameOrId.toLowerCase().trim()) ||
        nameOrId.toLowerCase().includes(s.id.replace(/_/g, ' ')))
  );
  return fuzzy?.id ?? null;
}
