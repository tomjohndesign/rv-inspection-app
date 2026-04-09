import { G3970_IMAGES } from './rv-images';

export type InspectionStatus = 'pending' | 'good' | 'concern' | 'fail';

// Step types determine how the UI renders:
// - 'locate': Guidance only, shows "Next" button (no pass/fail)
// - 'inspect': Visual inspection, shows Pass/Fail buttons
// - 'action': Requires user to perform action, shows Pass/Fail
// - 'observe': Listen/watch for something, shows Pass/Fail
export type StepType = 'locate' | 'inspect' | 'action' | 'observe';

export interface InspectionStep {
  instruction: string;
  details?: string;
  expectedResult?: string;
  warningNote?: string;
  stepType?: StepType; // If not specified, inferred from instruction
  referenceImageUrl?: string; // Step-specific image
}

export interface InspectionItem {
  id: string;
  title: string;
  description: string;
  location: string;
  steps: InspectionStep[];
  referenceImageUrl?: string;
  referenceImageCaption?: string;
  videoReference?: string;
  knownIssue?: string;
  manufacturerNote?: string;
}

export interface InspectionZone {
  id: string;
  name: string;
  shortName: string;
  color: string;
  items: InspectionItem[];
}

export interface InspectionResult {
  itemId: string;
  status: InspectionStatus;
  notes: string;
  photos: string[];
  videos: string[];
  voiceNotes: string[];
  timestamp: number;
}

// Helper function to infer step type from instruction text
export function inferStepType(step: InspectionStep): StepType {
  if (step.stepType) return step.stepType;
  
  const instruction = step.instruction.toLowerCase();
  
  // Locate steps - guidance only
  if (instruction.startsWith('locate') || 
      instruction.startsWith('find') ||
      instruction.startsWith('note ') ||
      instruction.startsWith('count ') ||
      (instruction.startsWith('go ') && !step.expectedResult)) {
    return 'locate';
  }
  
  // Observe steps - watching/listening
  if (instruction.startsWith('listen') || 
      instruction.startsWith('watch') ||
      instruction.startsWith('observe')) {
    return 'observe';
  }
  
  // Action steps - doing something
  if (instruction.startsWith('open') || 
      instruction.startsWith('close') ||
      instruction.startsWith('press') ||
      instruction.startsWith('push') ||
      instruction.startsWith('pull') ||
      instruction.startsWith('turn') ||
      instruction.startsWith('extend') ||
      instruction.startsWith('retract') ||
      instruction.startsWith('operate') ||
      instruction.startsWith('test') ||
      instruction.startsWith('run') ||
      instruction.startsWith('perform') ||
      instruction.startsWith('connect') ||
      instruction.startsWith('disconnect')) {
    return 'action';
  }
  
  // Default to inspect for everything else
  return 'inspect';
}

// Check if a step requires pass/fail (vs just "Next")
export function stepRequiresRating(step: InspectionStep): boolean {
  const type = inferStepType(step);
  // Locate steps don't need pass/fail, everything else does
  return type !== 'locate';
}

// Generate a relevant image search term for a step
export function getImageSearchTerm(item: InspectionItem, step: InspectionStep): string {
  // Extract key terms from the item title and step instruction
  const itemTitle = item.title;
  
  // Common RV-specific terms to include for better results
  const rvContext = 'RV trailer';
  
  // Build a search query prioritizing the item title (e.g., "GEN-Y Gooseneck Hitch")
  return `${itemTitle} ${rvContext}`;
}

// Generate a Google Images search URL for reference
export function getImageSearchUrl(item: InspectionItem, step: InspectionStep): string {
  const term = getImageSearchTerm(item, step);
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(term)}`;
}

// Brinkley Owner's Hub video and manual reference URLs
const BRINKLEY_REFS = {
  ownersManual: 'https://www.brinkleyrv.com/wp-content/uploads/Docs/Owners_Manuals/Model_G_FW/Brinkley-RV-Model-G-Owners-Manual-US-EN-2025.03.20.pdf',
  ownersHub: 'https://www.brinkleyrv.com/owners-hub/model-g',
  videos: {
    quickStart: 'https://www.youtube.com/watch?v=yPRK6cPaQFo',
    generator: 'https://www.youtube.com/watch?v=generator-operation',
    electrical: 'https://www.youtube.com/watch?v=electrical-overview',
    plumbing: 'https://www.youtube.com/watch?v=plumbing-overview',
    slides: 'https://www.youtube.com/watch?v=slide-operation',
    levelUp: 'https://www.youtube.com/watch?v=level-up',
    waterHeater: 'https://www.youtube.com/watch?v=water-heater',
  }
};

export const ZONES: InspectionZone[] = [
  // ==========================================
  // ZONE 1: EXTERIOR - FRONT CAP & HITCH
  // ==========================================
  {
    id: 'exterior-front',
    name: 'Exterior - Front Cap & Hitch',
    shortName: 'Front',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'geny-hitch',
        title: 'GEN-Y Gooseneck Hitch',
        description: 'Inspect hitch assembly and mounting',
        location: 'Front of trailer - underneath, visible from front',
        referenceImageUrl: '/images/ref/geny-hitch.jpg',
        referenceImageCaption: 'GEN-Y gooseneck coupler showing locking handle and safety chain anchors',
        steps: [
          {
            instruction: 'Locate the GEN-Y gooseneck coupler at the front underside of the trailer',
            details: 'The coupler should be centered and visible when looking up from the front',
            stepType: 'locate',
          },
          {
            instruction: 'Inspect the coupler jaw for any cracks or deformation',
            expectedResult: 'Jaw should be smooth with no visible stress marks, cracks, or wear patterns',
            stepType: 'inspect',
          },
          {
            instruction: 'Open and close the locking handle several times',
            details: 'Lift the handle to release, then push down firmly to lock',
            expectedResult: 'Handle should move smoothly with positive engagement when locked',
            stepType: 'action',
          },
          {
            instruction: 'Check that the locking pin engages fully through the handle',
            expectedResult: 'Pin should pass completely through without resistance',
            stepType: 'inspect',
          },
          {
            instruction: 'Inspect both safety chain anchor points on each side of coupler',
            details: 'These are the D-ring or loop mounts for safety chains',
            expectedResult: 'Anchors should have no cracks, be welded solidly, with no movement when tugged',
            stepType: 'inspect',
          },
          {
            instruction: 'Check all visible mounting bolts connecting hitch to frame',
            expectedResult: 'Bolts should be tight with no visible rust or corrosion',
            warningNote: 'Loose mounting bolts are a critical safety concern - do not accept delivery',
            stepType: 'inspect',
          },
          {
            instruction: 'Verify the 7-way electrical plug holder is present and undamaged',
            expectedResult: 'Plug holder should be securely mounted with no broken clips',
            stepType: 'inspect',
          }
        ]
      },
      {
        id: 'front-cap',
        title: 'Front Cap Exterior',
        description: 'Check front cap for damage, seals, and water intrusion',
        location: 'Front exterior face of the trailer',
        steps: [
          {
            instruction: 'Stand back 10 feet and visually scan entire front cap',
            details: 'Look for any obvious damage, color differences, or misalignment',
            expectedResult: 'Cap should appear uniform with no visible defects',
          },
          {
            instruction: 'Walk close and inspect the fiberglass surface with your hand',
            details: 'Run your palm across the surface feeling for bumps, soft spots, or rough areas',
            expectedResult: 'Surface should be smooth and uniformly firm',
          },
          {
            instruction: 'Check all sealant lines around the cap perimeter',
            details: 'Follow the sealant where the cap meets the sidewalls on both edges',
            expectedResult: 'Sealant should be continuous with no gaps, cracks, or separation',
            warningNote: 'Gap in sealant = water intrusion risk. Document immediately.',
          },
          {
            instruction: 'Inspect around all clearance lights on top and sides',
            details: 'There are typically 5 amber lights across the top and 2 on each side',
            expectedResult: 'Sealant around each light base should be intact, lights should be firmly mounted',
          },
          {
            instruction: 'Turn on clearance lights and verify all illuminate',
            details: 'This may require turning on parking lights at the OneControl panel inside',
            expectedResult: 'All 9+ clearance lights should illuminate amber',
          },
          {
            instruction: 'Check for any delamination bubbles under the gel coat',
            details: 'Look for any raised areas or bubbles, especially near bottom edge',
            expectedResult: 'Surface should be bonded flat with no bubbling',
          }
        ]
      },
      {
        id: 'landing-gear',
        title: 'Landing Gear Operation',
        description: 'Test electric landing gear full cycle',
        location: 'Front underside - two legs on either side of hitch',
        videoReference: 'Auto Level - General Operation Overview (Model G)',
        steps: [
          {
            instruction: 'Locate the landing gear control - either at OneControl panel or dedicated switch',
            details: 'May also be controlled via OneControl app on your phone',
          },
          {
            instruction: 'With trailer supported, fully retract the landing gear',
            details: 'Press and hold the UP/RETRACT button',
            expectedResult: 'Both legs should retract smoothly and simultaneously',
          },
          {
            instruction: 'Listen for any grinding, clicking, or unusual motor sounds',
            expectedResult: 'Motor should produce steady hum, legs move without jerking',
            warningNote: 'Grinding noise indicates potential gear damage',
          },
          {
            instruction: 'Fully extend the landing gear down',
            details: 'Press and hold the DOWN/EXTEND button',
            expectedResult: 'Both legs should extend evenly until reaching full extension',
          },
          {
            instruction: 'Check that both leg pads are level and the same height when extended',
            expectedResult: 'Pads should be within 1/2 inch of each other',
          },
          {
            instruction: 'Inspect the landing gear leg tubes for any bending or damage',
            expectedResult: 'Tubes should be straight with no dents or deformation',
          },
          {
            instruction: 'Verify the stabilizer foot pads are present and not cracked',
            expectedResult: 'Rubber or plastic pads should be intact on each leg bottom',
          }
        ]
      },
      {
        id: 'propane-tanks',
        title: 'Propane Tanks & Regulator',
        description: 'Inspect LP system components at front',
        location: 'Front compartment - driver side behind access door',
        manufacturerNote: 'Per Owner\'s Manual Section 20: Propane Gas Cylinders',
        steps: [
          {
            instruction: 'Open the propane tank compartment door on the driver side front',
            details: 'Door should have a positive latch mechanism',
          },
          {
            instruction: 'Verify two 30lb propane tanks are present and secured',
            expectedResult: 'Both tanks should be held firmly with tank brackets/straps',
          },
          {
            instruction: 'Check the OPD valves on top of each tank',
            details: 'OPD = Overfill Protection Device - triangular handwheel shape',
            expectedResult: 'Valves should turn smoothly and show no corrosion',
          },
          {
            instruction: 'Inspect the propane regulator mounted between tanks',
            details: 'Two-stage regulator with pigtail hoses going to each tank',
            expectedResult: 'Regulator should show no damage, vent facing down, cover intact',
          },
          {
            instruction: 'Check both pigtail hoses from regulator to tanks',
            expectedResult: 'Hoses should have no cracks, kinks, or signs of weathering',
          },
          {
            instruction: 'Verify the changeover lever on regulator moves freely',
            details: 'Lever switches between Tank 1 and Tank 2',
            expectedResult: 'Lever should flip smoothly between both positions',
          },
          {
            instruction: 'Inspect LP supply line exiting compartment into RV',
            expectedResult: 'Line should be properly secured with no rubbing points',
          },
          {
            instruction: 'Perform soap bubble leak test on all connections',
            details: 'Spray soapy water on each connection and watch for bubbles',
            expectedResult: 'No bubbles should form at any connection point',
            warningNote: 'ANY bubble formation indicates a leak - do not accept until repaired',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 2: EXTERIOR - DRIVER SIDE
  // ==========================================
  {
    id: 'exterior-driver',
    name: 'Exterior - Driver Side',
    shortName: 'Driver',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'entry-door',
        title: 'Main Entry Door',
        description: 'Check entry door operation, seals, and components',
        location: 'Driver side - main entry near middle of trailer',
        knownIssue: 'RECALL REC-2502: Entry steps mounting bolts may loosen. Verify all mounting hardware is tight.',
        videoReference: 'How-To: Entry Steps and Door Operations',
        steps: [
          {
            instruction: 'Open the main entry door from outside using the keyless entry',
            details: 'Enter code on Bauer keyless entry pad',
            expectedResult: 'Lock should release with audible click, door should swing open freely',
          },
          {
            instruction: 'Open and close the door 5 times, checking for smooth operation',
            expectedResult: 'Door should not bind, stick, or require excessive force',
          },
          {
            instruction: 'Check the door seal gasket around entire door perimeter',
            details: 'Close door and inspect seal from inside looking for light gaps',
            expectedResult: 'No daylight visible around door edges when closed',
          },
          {
            instruction: 'Test the deadbolt lock from inside',
            details: 'Turn deadbolt knob to locked position',
            expectedResult: 'Deadbolt should extend fully into strike plate',
          },
          {
            instruction: 'Test the screen door slide and latch',
            details: 'Lippert Screen Shot integrated screen',
            expectedResult: 'Screen should slide smoothly and latch securely',
          },
          {
            instruction: 'Check the window shade in the entry door operates',
            expectedResult: 'Shade should roll up and down smoothly',
          },
          {
            instruction: 'Inspect the entry grab handle mounting',
            expectedResult: 'Handle should be firmly mounted with no movement',
          },
          {
            instruction: 'CRITICAL: Inspect entry step mounting bolts (RECALL ITEM)',
            details: 'Check all bolts securing step assembly to trailer frame',
            expectedResult: 'All bolts must be tight - verify with wrench if possible',
            warningNote: 'This is a safety recall item. Document any loose mounting hardware.',
          },
          {
            instruction: 'Operate entry steps - extend and retract',
            details: 'Steps should auto-deploy when door opens',
            expectedResult: 'Steps extend fully and retract when door closes',
          },
          {
            instruction: 'Check step tread surfaces for secure attachment',
            expectedResult: 'No loose treads or sharp edges',
          }
        ]
      },
      {
        id: 'slide-1-driver',
        title: 'Living Room Slide-Out',
        description: 'Test slide operation, seals, and topper',
        location: 'Driver side - main living area slide',
        videoReference: 'U-Sofa - General Operation (Model G)',
        manufacturerNote: 'Per Owner\'s Manual Section 9: Lippert Hydraulic Slide-Out System',
        steps: [
          {
            instruction: 'Before extending: inspect slide topper awning fabric',
            details: 'Look up at rolled topper fabric above slide opening',
            expectedResult: 'Fabric should be tightly wound with no visible tears or fraying',
          },
          {
            instruction: 'Note position of slide room in retracted state',
            details: 'Check that rubber seals are pressed evenly against opening',
          },
          {
            instruction: 'From OneControl panel, press and hold SLIDE OUT button',
            details: 'Slide will begin extending - keep holding until fully extended',
            expectedResult: 'Slide should move smoothly without jerking or unusual noise',
          },
          {
            instruction: 'Watch slide topper as slide extends',
            expectedResult: 'Topper fabric should unroll evenly, maintaining tension',
          },
          {
            instruction: 'Listen for any grinding or metal-on-metal sounds during extension',
            expectedResult: 'Only hydraulic motor hum should be audible',
            warningNote: 'Grinding noise indicates misalignment or mechanical issue',
          },
          {
            instruction: 'With slide fully extended, check gap around entire perimeter',
            details: 'Walk around slide room checking all four sides',
            expectedResult: 'Gap should be even on all sides, typically 1/8 to 1/4 inch',
          },
          {
            instruction: 'Inspect outer bulb seal for any damage or gaps',
            expectedResult: 'Rubber seal should be continuous with no tears',
          },
          {
            instruction: 'Go inside and check inner wiper seal',
            details: 'Look at where slide room meets interior wall',
            expectedResult: 'Wiper seal should contact slide room evenly all around',
          },
          {
            instruction: 'Retract the slide fully using SLIDE IN button',
            expectedResult: 'Slide should retract smoothly to original position',
          },
          {
            instruction: 'Verify slide topper re-rolls tightly',
            expectedResult: 'No bunching or loose fabric visible',
          }
        ]
      },
      {
        id: 'compartment-doors-driver',
        title: 'Storage Compartment Doors - Driver',
        description: 'Check all pass-through and storage compartment doors',
        location: 'Driver side - multiple compartments from front to rear',
        steps: [
          {
            instruction: 'Open front pass-through storage compartment',
            details: 'Lift handle and pull door open',
            expectedResult: 'Door should open smoothly with gas strut assistance',
          },
          {
            instruction: 'Check gas struts hold door in open position',
            expectedResult: 'Door should stay open without support',
          },
          {
            instruction: 'Inspect compartment interior for any water stains or damage',
            expectedResult: 'Interior should be dry with no discoloration',
          },
          {
            instruction: 'Check door seal around perimeter',
            expectedResult: 'Rubber seal intact and pliable, not dried or cracked',
          },
          {
            instruction: 'Close door and verify latch engages securely',
            expectedResult: 'Door should close flush with positive latch click',
          },
          {
            instruction: 'Repeat steps for each storage compartment on driver side',
            details: 'Typically 3-4 compartment doors depending on floorplan',
          },
          {
            instruction: 'Test all compartment door locks with provided keys',
            expectedResult: 'All locks should operate with same key',
          }
        ]
      },
      {
        id: 'awning-main',
        title: 'Main Awning - Solera',
        description: 'Test power awning extend and retract',
        location: 'Driver side - full length main awning',
        videoReference: 'Awnings – (Lippert Solera) Pitch, Rain Dump, & Wind Resistance',
        steps: [
          {
            instruction: 'Locate awning control - OneControl panel or dedicated switch',
          },
          {
            instruction: 'Press EXTEND button and observe awning deploy',
            expectedResult: 'Awning should extend smoothly and evenly on both ends',
          },
          {
            instruction: 'Extend awning fully (typically 8-10 feet)',
            expectedResult: 'Both arms should be at same extension length',
          },
          {
            instruction: 'Inspect awning fabric for any tears, stains, or mold',
            expectedResult: 'Fabric should be clean and intact',
          },
          {
            instruction: 'Check the aluminum roller bar at fabric edge',
            expectedResult: 'Roller should be straight with no bends or dents',
          },
          {
            instruction: 'Verify LED light strip along awning operates',
            details: 'Toggle awning lights from OneControl',
            expectedResult: 'Full LED strip should illuminate evenly',
          },
          {
            instruction: 'Test awning pitch adjustment',
            details: 'Use pitch button to tilt awning for rain runoff',
            expectedResult: 'Awning should tilt without binding',
          },
          {
            instruction: 'Fully retract awning',
            expectedResult: 'Fabric should roll up evenly without bunching',
          },
          {
            instruction: 'Verify awning arms seat fully against trailer',
            expectedResult: 'Both arms should be tight against sidewall',
          }
        ]
      },
      {
        id: 'windows-driver',
        title: 'Windows - Driver Side',
        description: 'Check all windows for operation and seals',
        location: 'Driver side - all window openings',
        steps: [
          {
            instruction: 'Count total windows on driver side and note locations',
            details: 'G3970 typically has 4-5 windows on driver side',
          },
          {
            instruction: 'For each window: check exterior sealant',
            expectedResult: 'Continuous bead of sealant around entire frame',
          },
          {
            instruction: 'Go inside and open each window',
            details: 'Flip latches and push window open',
            expectedResult: 'Windows should open and close smoothly',
          },
          {
            instruction: 'Check window screens for tears or damage',
            expectedResult: 'Screen mesh intact with no holes',
          },
          {
            instruction: 'For double-pane windows: check for fogging between panes',
            details: 'Your unit has dual-pane upgrade',
            expectedResult: 'No condensation or fogging visible between glass layers',
            warningNote: 'Fogging indicates seal failure - requires window replacement',
          },
          {
            instruction: 'Verify window locks engage properly',
            expectedResult: 'Latches should click into locked position',
          },
          {
            instruction: 'Close and lock each window securely',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 3: EXTERIOR - PASSENGER SIDE
  // ==========================================
  {
    id: 'exterior-passenger',
    name: 'Exterior - Passenger Side',
    shortName: 'Passenger',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'slide-2-passenger',
        title: 'Bedroom Slide-Out',
        description: 'Test bedroom slide operation and seals',
        location: 'Passenger side - front bedroom area',
        steps: [
          {
            instruction: 'Inspect slide topper fabric before extending',
            expectedResult: 'Fabric tightly rolled with no visible damage',
          },
          {
            instruction: 'Extend bedroom slide using OneControl panel',
            expectedResult: 'Slide should move smoothly without hesitation',
          },
          {
            instruction: 'Listen for any unusual sounds during operation',
            expectedResult: 'Only hydraulic motor sound, no grinding or scraping',
          },
          {
            instruction: 'Check seal gaps around extended slide perimeter',
            expectedResult: 'Even gap on all four sides',
          },
          {
            instruction: 'Go inside and verify slide room floor is level with main floor',
            expectedResult: 'No step up or down into slide room',
          },
          {
            instruction: 'Retract slide and verify topper re-rolls properly',
            expectedResult: 'Fabric should roll evenly without bunching',
          }
        ]
      },
      {
        id: 'water-heater-exterior',
        title: 'Tankless Water Heater (Exterior)',
        description: 'Inspect RVMP FlexTemp water heater exterior access',
        location: 'Passenger side - dedicated access door',
        manufacturerNote: 'RVMP flexTemp Tankless Water Heater - Owner\'s Manual Section 21I',
        knownIssue: 'Known issue: Hot water coil leaks. Check for any water staining around unit.',
        videoReference: 'RVMP Hot water Heater Troubleshooting',
        steps: [
          {
            instruction: 'Locate the water heater access door on passenger side',
            details: 'Door is typically marked with water heater label',
          },
          {
            instruction: 'Open access door and inspect the RVMP unit',
            expectedResult: 'Unit should be clean with no visible damage',
          },
          {
            instruction: 'Check for any water staining around or below the unit',
            expectedResult: 'No water stains, rust, or mineral deposits visible',
            warningNote: 'Water staining indicates potential coil leak - known issue',
          },
          {
            instruction: 'Inspect exhaust vent outlet for obstructions',
            details: 'Look for insect nests, debris, or damage',
            expectedResult: 'Vent should be completely clear',
          },
          {
            instruction: 'Verify air inlet louvers are open and unobstructed',
            expectedResult: 'All louvers should be clear of debris',
          },
          {
            instruction: 'Check sealant around access door frame',
            expectedResult: 'Continuous seal with no gaps',
          },
          {
            instruction: 'Close and secure access door',
          }
        ]
      },
      {
        id: 'compartment-doors-passenger',
        title: 'Storage Compartment Doors - Passenger',
        description: 'Check all storage compartments on passenger side',
        location: 'Passenger side - multiple compartments',
        steps: [
          {
            instruction: 'Open and inspect each storage compartment door',
            details: 'Check door operation, gas struts, and interior condition',
          },
          {
            instruction: 'Verify pass-through access to driver side compartments',
            expectedResult: 'Should be able to reach through to driver side',
          },
          {
            instruction: 'Check all door seals for condition',
            expectedResult: 'Seals pliable and intact, not dried or cracked',
          },
          {
            instruction: 'Inspect for water intrusion signs in each compartment',
            expectedResult: 'Dry interior, no staining or mold',
          },
          {
            instruction: 'Test all locks with key',
            expectedResult: 'Locks operate smoothly',
          }
        ]
      },
      {
        id: 'windows-passenger',
        title: 'Windows - Passenger Side',
        description: 'Check all passenger side windows',
        location: 'Passenger side - all window openings',
        steps: [
          {
            instruction: 'Inspect exterior sealant around each window frame',
            expectedResult: 'Continuous sealant with no gaps or cracks',
          },
          {
            instruction: 'Open and close each window from inside',
            expectedResult: 'Smooth operation on all windows',
          },
          {
            instruction: 'Check dual-pane windows for seal failure',
            expectedResult: 'No fogging between panes',
          },
          {
            instruction: 'Verify all screens are intact',
            expectedResult: 'No tears or holes in screen mesh',
          },
          {
            instruction: 'Test window locks',
            expectedResult: 'All latches engage properly',
          }
        ]
      },
      {
        id: 'shore-power',
        title: 'Shore Power Connection',
        description: 'Inspect 50-amp shore power cord and connection',
        location: 'Passenger side - electrical compartment',
        videoReference: 'Power Cord - Connecting to 50-Amp Shore Power (Model G)',
        steps: [
          {
            instruction: 'Locate shore power cord reel compartment',
          },
          {
            instruction: 'Extend power cord fully and inspect for damage',
            details: 'Look for cuts, abrasions, or exposed wires',
            expectedResult: 'Cord insulation intact throughout length',
          },
          {
            instruction: 'Inspect 50-amp plug prongs',
            expectedResult: 'Prongs should be straight and not corroded',
          },
          {
            instruction: 'Check weatherproof inlet cover on trailer',
            expectedResult: 'Cover should close securely over inlet',
          },
          {
            instruction: 'Connect to shore power and verify connection seats fully',
            expectedResult: 'Plug should seat flush with no gaps',
          },
          {
            instruction: 'Retract cord and verify reel operates smoothly',
            expectedResult: 'Cord retracts evenly without binding',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 4: EXTERIOR - REAR / GARAGE
  // ==========================================
  {
    id: 'exterior-rear',
    name: 'Exterior - Rear & Garage',
    shortName: 'Rear',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'ramp-door',
        title: 'Garage Ramp Door',
        description: 'Test ramp door operation and patio mode',
        location: 'Rear of trailer - garage access',
        videoReference: 'Patio & Ramp Door - Opening, Setup, & Closing Overview (Model G)',
        steps: [
          {
            instruction: 'Locate ramp door control inside garage or on OneControl',
          },
          {
            instruction: 'Lower ramp door fully to ground',
            expectedResult: 'Ramp should lower smoothly and evenly',
          },
          {
            instruction: 'Listen for cable operation during lowering',
            expectedResult: 'Cables should not make grinding or popping sounds',
          },
          {
            instruction: 'Inspect both lift cables for fraying',
            expectedResult: 'Cable strands intact with no broken wires',
            warningNote: 'Frayed cables are a safety hazard - do not operate',
          },
          {
            instruction: 'Check ramp door springs and hinges',
            expectedResult: 'Hardware should be secure with no rust',
          },
          {
            instruction: 'Walk on ramp to test support',
            expectedResult: 'Ramp should not flex excessively or make noise',
          },
          {
            instruction: 'Raise ramp door fully',
            expectedResult: 'Door should close flush with trailer',
          },
          {
            instruction: 'Verify ramp door seal around perimeter',
            expectedResult: 'Rubber seal should contact frame when closed',
          },
          {
            instruction: 'Check screen option for patio mode if equipped',
          }
        ]
      },
      {
        id: 'patio-awning',
        title: 'Rear Patio Awning - Girard',
        description: 'Test power patio awning operation',
        location: 'Rear - above garage ramp door',
        videoReference: 'Awnings - Operating the Rear Patio Awning',
        steps: [
          {
            instruction: 'Locate patio awning control',
            details: 'May be separate from main awning control',
          },
          {
            instruction: 'Extend patio awning fully',
            expectedResult: 'Awning should deploy evenly from both sides',
          },
          {
            instruction: 'Inspect fabric for damage or staining',
            expectedResult: 'Fabric clean and intact',
          },
          {
            instruction: 'Check LED lighting if equipped',
            expectedResult: 'All LEDs illuminate evenly',
          },
          {
            instruction: 'Retract patio awning',
            expectedResult: 'Fabric rolls up tightly and evenly',
          }
        ]
      },
      {
        id: 'garage-entry-door',
        title: 'Garage Side Entry Door',
        description: 'Check garage entry door operation',
        location: 'Passenger side rear - garage access door',
        steps: [
          {
            instruction: 'Open garage entry door from outside',
            expectedResult: 'Door opens smoothly',
          },
          {
            instruction: 'Check door seal around perimeter',
            expectedResult: 'No daylight visible when door closed',
          },
          {
            instruction: 'Test lock from inside and outside',
            expectedResult: 'Lock engages and disengages smoothly',
          },
          {
            instruction: 'Check screen door operation',
            expectedResult: 'Screen slides smoothly and latches',
          },
          {
            instruction: 'Verify garage steps extend and retract',
            expectedResult: 'Steps auto-deploy with door opening',
          }
        ]
      },
      {
        id: 'exterior-speakers',
        title: 'Exterior Speakers',
        description: 'Test Rockford Fosgate exterior speaker zones',
        location: 'Rear and side exterior speaker locations',
        videoReference: 'Stereo System (Rockford Fosgate) - General Operation & Overview',
        steps: [
          {
            instruction: 'Locate exterior speakers near garage/patio area',
          },
          {
            instruction: 'Turn on Rockford Fosgate system inside',
            details: 'Power on using the main head unit or remote',
          },
          {
            instruction: 'Select exterior zone on stereo system',
            details: 'Use zone control on PMX-1R remote',
          },
          {
            instruction: 'Play audio and verify all exterior speakers work',
            expectedResult: 'Clear sound from all exterior speakers',
          },
          {
            instruction: 'Check speaker grilles are secure',
            expectedResult: 'Grilles firmly attached with no rattling',
          }
        ]
      },
      {
        id: 'fuel-station',
        title: 'Fuel Station',
        description: 'Inspect fuel station for generator/toys',
        location: 'Driver side rear - fuel station compartment',
        manufacturerNote: 'Owner\'s Manual Section 13: Fuel Station',
        steps: [
          {
            instruction: 'Open fuel station compartment door',
          },
          {
            instruction: 'Inspect fuel pump and hose condition',
            expectedResult: 'Pump and hose should be secure with no leaks',
          },
          {
            instruction: 'Check fuel meter display operates',
            expectedResult: 'Display should show fuel level',
          },
          {
            instruction: 'Inspect fuel tank filler cap and vent',
            expectedResult: 'Cap seals properly, vent unobstructed',
          },
          {
            instruction: 'Check for any fuel odor or staining',
            expectedResult: 'No fuel smell or visible leaks',
            warningNote: 'Any fuel leak is a fire hazard - do not accept',
          },
          {
            instruction: 'Verify emergency fuel shutoff location',
            details: 'Note location for future reference',
          }
        ]
      },
      {
        id: 'air-compressor',
        title: 'Air Compressor - Senco',
        description: 'Test onboard air compressor operation',
        location: 'Exterior compartment - typically passenger side rear',
        videoReference: 'Air Compressor (Senco) - General Operations & Overview',
        steps: [
          {
            instruction: 'Locate air compressor compartment',
          },
          {
            instruction: 'Turn on air compressor at control panel',
            expectedResult: 'Compressor should start and build pressure',
          },
          {
            instruction: 'Check pressure gauge reading',
            expectedResult: 'Should build to approximately 100-120 PSI',
          },
          {
            instruction: 'Test air hose quick disconnect',
            expectedResult: 'Disconnect clicks securely',
          },
          {
            instruction: 'Listen for any air leaks',
            expectedResult: 'No hissing sounds when pressurized',
          },
          {
            instruction: 'Turn off compressor and drain moisture',
            details: 'Open drain valve briefly at bottom of tank',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 5: ROOF
  // ==========================================
  {
    id: 'roof',
    name: 'Roof Inspection',
    shortName: 'Roof',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'roof-access',
        title: 'Access Roof Safely',
        description: 'Use ladder and inspect roof surface',
        location: 'Rear ladder access to roof',
        steps: [
          {
            instruction: 'Ensure trailer is level and stabilized before climbing',
            warningNote: 'Do not climb on roof if wet or icy',
          },
          {
            instruction: 'Use rear ladder - test each rung before full weight',
            expectedResult: 'Ladder should be firmly mounted with no loose rungs',
          },
          {
            instruction: 'Step only on designated walking areas (typically center)',
            details: 'Do not walk on skylights or thin membrane areas',
          },
          {
            instruction: 'Scan entire roof surface for any punctures or damage',
            expectedResult: 'No tears, holes, or punctures visible',
          },
          {
            instruction: 'Check for ponding water or low spots',
            expectedResult: 'Roof should be relatively flat with no standing water',
          }
        ]
      },
      {
        id: 'roof-membrane',
        title: 'Roof Membrane & Seams',
        description: 'Inspect Alpha roof membrane and all seams',
        location: 'Entire roof surface',
        steps: [
          {
            instruction: 'Walk the perimeter checking edge sealant',
            expectedResult: 'Continuous seal along all edges',
          },
          {
            instruction: 'Check all seam tape for lifting or bubbling',
            expectedResult: 'Seam tape should be flat and adhered',
          },
          {
            instruction: 'Inspect around all roof penetrations',
            details: 'Vents, AC units, antennas, etc.',
            expectedResult: 'Sealant intact around every penetration',
          },
          {
            instruction: 'Press gently on membrane to feel for soft spots',
            expectedResult: 'Membrane should be firm with no spongy areas',
            warningNote: 'Soft spots indicate water damage beneath',
          },
          {
            instruction: 'Check for any debris or branches that could damage roof',
            expectedResult: 'Roof surface should be clear',
          }
        ]
      },
      {
        id: 'ac-units',
        title: 'Air Conditioning Units (3x)',
        description: 'Inspect three roof-mounted AC units',
        location: 'Roof - front, middle, rear positions',
        steps: [
          {
            instruction: 'Locate all three AC units on roof',
            details: 'G3970 has 3 AC units with heat pumps',
          },
          {
            instruction: 'Inspect sealant around base of each unit',
            expectedResult: 'Continuous seal with no gaps or cracks',
          },
          {
            instruction: 'Check each AC shroud for cracks or damage',
            expectedResult: 'Shroud plastic intact with no breaks',
          },
          {
            instruction: 'Verify mounting bolts are tight on each unit',
            expectedResult: 'No movement when gently pressed',
          },
          {
            instruction: 'Go inside and run each AC unit on high',
            details: 'Test from OneControl - all 3 zones',
            expectedResult: 'Cold air from each unit, no unusual noise',
          },
          {
            instruction: 'Test heat pump mode on each unit',
            expectedResult: 'Warm air produced on heat setting',
          }
        ]
      },
      {
        id: 'solar-panels',
        title: 'Solar Panel System (800W)',
        description: 'Inspect roof-mounted solar panels',
        location: 'Roof - solar panels mounted across surface',
        knownIssue: 'RECALL 25V042000: Solar charge controller fire risk. Verify recall has been performed.',
        videoReference: 'Solar System & Inverter (Rich Solar) - General Operation & Overview',
        steps: [
          {
            instruction: 'Count and inspect all solar panels',
            details: 'Verify 800W total system (typically 4x200W panels)',
            expectedResult: 'All panels present and secured',
          },
          {
            instruction: 'Check each panel glass for cracks or damage',
            expectedResult: 'No cracks, chips, or clouding on any panel',
          },
          {
            instruction: 'Inspect mounting brackets on each panel',
            expectedResult: 'Brackets secure with no movement',
          },
          {
            instruction: 'Check wiring connections at each panel',
            expectedResult: 'Connectors fully seated and protected',
          },
          {
            instruction: 'Verify wiring routes are secured and protected',
            expectedResult: 'No exposed wires or rubbing points',
          },
          {
            instruction: 'RECALL CHECK: Verify solar charge controller recall completed',
            details: 'Ask for documentation of recall 25V042000 completion',
            warningNote: 'This is a fire safety recall - must be documented as complete',
          },
          {
            instruction: 'Go inside and check solar input on Victron display',
            expectedResult: 'Solar charging should show when in sunlight',
          }
        ]
      },
      {
        id: 'roof-vents',
        title: 'Roof Vents & Skylights',
        description: 'Inspect all roof vents and skylight(s)',
        location: 'Roof - various vent locations',
        steps: [
          {
            instruction: 'Locate bathroom vent fan(s)',
          },
          {
            instruction: 'Check vent cover for cracks',
            expectedResult: 'Cover intact with no UV damage',
          },
          {
            instruction: 'Inspect sealant around vent base',
            expectedResult: 'Continuous seal, no gaps',
          },
          {
            instruction: 'Operate vent fan from inside',
            expectedResult: 'Fan operates on all speeds',
          },
          {
            instruction: 'Check Winegard antenna/WiFi dome',
            expectedResult: 'Dome intact, mounting secure',
          },
          {
            instruction: 'Inspect plumbing vent pipes',
            expectedResult: 'Caps in place, sealant intact at base',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 6: UNDERCARRIAGE
  // ==========================================
  {
    id: 'undercarriage',
    name: 'Undercarriage',
    shortName: 'Under',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'moryde-suspension',
        title: 'MORryde Independent Suspension',
        description: 'Inspect upgraded independent suspension system',
        location: 'Underside - wheel/axle assemblies',
        manufacturerNote: 'Your unit has MORryde IS upgrade - not standard solid axles',
        steps: [
          {
            instruction: 'Get under trailer safely (use creeper if available)',
            details: 'Ensure trailer is on level ground and stabilized',
          },
          {
            instruction: 'Locate MORryde independent suspension arms',
            details: 'Each wheel has its own suspension arm',
          },
          {
            instruction: 'Inspect rubber pivot bushings on each arm',
            expectedResult: 'Bushings should show no cracking or separation',
          },
          {
            instruction: 'Check shock absorbers for leaks',
            expectedResult: 'No oil weeping from shock body or seals',
          },
          {
            instruction: 'Verify all suspension mounting bolts are tight',
            expectedResult: 'No loose hardware visible',
          },
          {
            instruction: 'Check for any rubbing marks on suspension components',
            expectedResult: 'No interference marks or wear patterns',
          },
          {
            instruction: 'Inspect brake lines to each wheel',
            expectedResult: 'Lines secured and not rubbing',
          }
        ]
      },
      {
        id: 'tires-wheels',
        title: 'Tires & Wheels',
        description: 'Inspect all tires, wheels, and lug nuts',
        location: 'All wheel positions',
        manufacturerNote: 'Owner\'s Manual Section 5E: Tire Safety Information',
        steps: [
          {
            instruction: 'Check tire pressure on all tires with gauge',
            details: 'Proper pressure listed on door jamb sticker',
            expectedResult: 'All tires at specified PSI (typically 80 PSI for ST tires)',
          },
          {
            instruction: 'Inspect tread depth on each tire',
            details: 'Use penny test - if you see Lincoln\'s head, tread is low',
            expectedResult: 'Adequate tread depth remaining',
          },
          {
            instruction: 'Look for any bulges, cracks, or weather checking',
            expectedResult: 'Sidewalls smooth with no visible damage',
          },
          {
            instruction: 'Check tire manufacture date (DOT code)',
            details: 'Last 4 digits show week and year of manufacture',
            expectedResult: 'Tires less than 5 years old',
            warningNote: 'Tires older than 5 years should be replaced regardless of tread',
          },
          {
            instruction: 'Verify all lug nuts are present and tight',
            details: 'Use torque wrench if available - typically 120 ft-lbs',
            expectedResult: 'All lugs tight, no missing nuts',
          },
          {
            instruction: 'Check wheel hub for grease leaks',
            expectedResult: 'Hub should be dry with no grease seepage',
          },
          {
            instruction: 'Inspect spare tire mounting and condition',
            expectedResult: 'Spare properly mounted and inflated',
          }
        ]
      },
      {
        id: 'brakes',
        title: 'Electric Brakes',
        description: 'Inspect electric brake system',
        location: 'Each wheel - brake drums/discs',
        steps: [
          {
            instruction: 'Look through wheel spokes at brake components',
          },
          {
            instruction: 'Check brake wiring connections at each wheel',
            expectedResult: 'Wiring secured and connectors tight',
          },
          {
            instruction: 'Inspect brake drums/discs for scoring',
            expectedResult: 'Smooth surface with no deep grooves',
          },
          {
            instruction: 'Check brake magnets for wear',
            details: 'Visible through backing plate if equipped',
            expectedResult: 'Magnets should not be worn to copper',
          },
          {
            instruction: 'Verify breakaway switch cable is connected',
            location: 'Front - near hitch area',
            expectedResult: 'Cable attached and not frayed',
          },
          {
            instruction: 'Test breakaway switch - pull pin and release',
            expectedResult: 'Battery should engage brakes when pin pulled',
          }
        ]
      },
      {
        id: 'tanks-underside',
        title: 'Holding Tanks',
        description: 'Inspect fresh, gray, and black water tanks',
        location: 'Underside - tank locations vary',
        steps: [
          {
            instruction: 'Locate fresh water tank',
            details: 'Typically forward position',
          },
          {
            instruction: 'Check fresh tank mounting straps',
            expectedResult: 'Straps tight with no sagging',
          },
          {
            instruction: 'Inspect tank for cracks or damage',
            expectedResult: 'No visible damage or staining',
          },
          {
            instruction: 'Locate gray water tank(s)',
            details: 'May have multiple gray tanks',
          },
          {
            instruction: 'Check gray tank condition and mounting',
            expectedResult: 'Secure mounting, no leaks',
          },
          {
            instruction: 'Locate black water tank',
            details: 'Near bathroom location',
          },
          {
            instruction: 'Verify black tank flush connection accessible',
          },
          {
            instruction: 'Check all tank drain valves operate',
            expectedResult: 'Valves open and close freely',
          }
        ]
      },
      {
        id: 'frame-inspection',
        title: 'Frame & Belly Pan',
        description: 'Inspect main frame rails and enclosed belly',
        location: 'Entire underside',
        steps: [
          {
            instruction: 'Inspect main frame rails for rust or damage',
            expectedResult: 'Frame painted with no heavy rust',
          },
          {
            instruction: 'Check cross members are welded/bolted securely',
            expectedResult: 'No loose or missing fasteners',
          },
          {
            instruction: 'Inspect enclosed underbelly fabric',
            expectedResult: 'No tears, holes, or sagging',
          },
          {
            instruction: 'Check for any hanging wires or hoses',
            expectedResult: 'All utilities secured inside belly',
          },
          {
            instruction: 'Verify dump valve handles accessible',
            expectedResult: 'Handles extend through belly properly',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 7: GENERATOR SYSTEM
  // ==========================================
  {
    id: 'generator',
    name: 'Generator System',
    shortName: 'Generator',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'generator-compartment',
        title: 'Generator Compartment Access',
        description: 'Open and inspect RVMP Flex Power 5500i compartment',
        location: 'Front - bottom front compartment',
        manufacturerNote: 'Owner\'s Manual Section 12: Generator',
        videoReference: 'Generator (RVMP Flex Power) - 5500i Generator Overview',
        steps: [
          {
            instruction: 'Locate generator compartment at front of trailer',
            details: 'Compartment door on front face, low position',
          },
          {
            instruction: 'Open compartment door',
            expectedResult: 'Door opens freely with working latch',
          },
          {
            instruction: 'Identify RVMP Flex Power 5500i generator',
            expectedResult: 'Generator should be clean with readable labels',
          },
          {
            instruction: 'Check for any fluid leaks beneath generator',
            expectedResult: 'No oil, fuel, or coolant visible',
          },
          {
            instruction: 'Verify compartment ventilation is unobstructed',
            details: 'Generator needs airflow for cooling',
            expectedResult: 'Vents clear with no debris',
          },
          {
            instruction: 'Check generator mounting bolts are secure',
            expectedResult: 'No movement when pushed',
          }
        ]
      },
      {
        id: 'generator-oil-check',
        title: 'Generator Oil Level Check',
        description: 'Check and verify proper oil level',
        location: 'Generator compartment - oil fill cap',
        manufacturerNote: 'WARNING: Never check oil with generator running - crankcase pressure risk',
        steps: [
          {
            instruction: 'ENSURE GENERATOR IS OFF AND COOL',
            warningNote: 'Never check oil on running or hot generator',
          },
          {
            instruction: 'Locate oil fill cap on generator engine',
            details: 'Yellow or orange cap typically',
          },
          {
            instruction: 'Unscrew oil fill cap and remove dipstick',
          },
          {
            instruction: 'Wipe dipstick clean with paper towel',
          },
          {
            instruction: 'Reinsert dipstick fully, then remove to read',
            expectedResult: 'Oil level should be between MIN and MAX marks',
          },
          {
            instruction: 'Check oil color and consistency',
            expectedResult: 'Oil should be amber to light brown, not black',
          },
          {
            instruction: 'Reinstall oil cap and secure',
          }
        ]
      },
      {
        id: 'generator-fuel-select',
        title: 'Fuel Selection - LP/Gasoline',
        description: 'Check dual-fuel selector operation',
        location: 'Generator control panel area',
        steps: [
          {
            instruction: 'Locate fuel selector switch on generator',
            details: 'Toggle or dial to select LP or GASOLINE',
          },
          {
            instruction: 'Verify switch moves between positions',
            expectedResult: 'Switch should click into each position',
          },
          {
            instruction: 'For gasoline operation, locate gasoline primer button',
            details: 'Only needed after generator service or fuel system empty',
          },
          {
            instruction: 'Verify gasoline fuel line connection from fuel station',
            expectedResult: 'Line connected and not kinked',
          },
          {
            instruction: 'Verify LP fuel line connection',
            expectedResult: 'LP line from propane system connected',
          }
        ]
      },
      {
        id: 'generator-start-gasoline',
        title: 'Generator Start - Gasoline Mode',
        description: 'Start and test generator on gasoline fuel',
        location: 'Generator control panel / OneControl',
        manufacturerNote: 'Per manual: Prime gasoline if brand new or ran out of fuel',
        steps: [
          {
            instruction: 'Set fuel selector to GASOLINE position',
          },
          {
            instruction: 'If first start or after service, press and hold PRIMER button',
            details: 'Hold 3-5 seconds until air bubbles stop in fuel line',
            warningNote: 'Do not over-prime - can flood engine',
          },
          {
            instruction: 'Verify both 20A and 30A circuit breakers are ON',
            expectedResult: 'Breakers in UP/ON position',
          },
          {
            instruction: 'Press and hold START button for 1 second, then release',
            details: 'Can use generator panel or OneControl',
            expectedResult: 'Generator should crank and start within 5 seconds',
          },
          {
            instruction: 'Observe OUTPUT READY LED turns GREEN',
            expectedResult: 'Green LED indicates generator ready for load',
          },
          {
            instruction: 'Let generator run for 2 minutes at no load',
            details: 'Allow engine to warm up',
            expectedResult: 'Engine should run smoothly with no sputtering',
          },
          {
            instruction: 'Check VFT display shows approximately 120V / 60Hz',
            expectedResult: 'Voltage: 118-122V, Frequency: 59-61Hz',
          },
          {
            instruction: 'Listen for any unusual engine sounds',
            expectedResult: 'Smooth engine sound, no knocking or misfiring',
          },
          {
            instruction: 'Press and hold START/STOP button to shut down',
            expectedResult: 'Generator should stop smoothly',
          }
        ]
      },
      {
        id: 'generator-start-lp',
        title: 'Generator Start - LP Mode',
        description: 'Start and test generator on propane fuel',
        location: 'Generator control panel / OneControl',
        steps: [
          {
            instruction: 'Verify propane tanks are open (valve turned left)',
          },
          {
            instruction: 'Set fuel selector to LP position',
          },
          {
            instruction: 'NOTE: No priming needed for LP mode',
            details: 'Primer is disconnected in LP mode',
          },
          {
            instruction: 'Press and hold START button for 1 second, then release',
            expectedResult: 'Generator should crank and start',
          },
          {
            instruction: 'Observe OUTPUT READY LED turns GREEN',
          },
          {
            instruction: 'Let generator run for 2 minutes at no load',
            expectedResult: 'Engine runs smoothly on LP fuel',
          },
          {
            instruction: 'Check VFT display readings',
            expectedResult: 'Voltage: 118-122V, Frequency: 59-61Hz',
          },
          {
            instruction: 'Listen for consistent engine operation',
            expectedResult: 'No surging or hunting at idle',
          },
          {
            instruction: 'Shut down generator using START/STOP button',
          }
        ]
      },
      {
        id: 'generator-load-test',
        title: 'Generator Load Test',
        description: 'Test generator under electrical load',
        location: 'Generator running - test from inside RV',
        steps: [
          {
            instruction: 'Start generator (either fuel mode)',
          },
          {
            instruction: 'Wait 2 minutes for generator to warm up',
          },
          {
            instruction: 'Inside RV, turn on one air conditioner',
            details: 'Use OneControl to activate AC zone 1',
            expectedResult: 'AC should start with no generator hesitation',
          },
          {
            instruction: 'Turn on second air conditioner',
            expectedResult: 'Generator should handle load, no breaker trip',
          },
          {
            instruction: 'Attempt to turn on third AC (full load test)',
            expectedResult: 'May or may not handle all 3 - depends on load',
          },
          {
            instruction: 'Check for any overload warning lights',
            expectedResult: 'Overload LED should NOT illuminate red',
          },
          {
            instruction: 'Turn off AC units one at a time',
          },
          {
            instruction: 'Test microwave operation on generator power',
            expectedResult: 'Microwave should operate normally',
          },
          {
            instruction: 'Shut down generator after testing',
          }
        ]
      },
      {
        id: 'generator-exhaust',
        title: 'Generator Exhaust System',
        description: 'Inspect exhaust routing and safety',
        location: 'Under front - exhaust outlet',
        manufacturerNote: 'WARNING: Exhaust gas is deadly. Never operate with exhaust leak.',
        steps: [
          {
            instruction: 'Locate exhaust pipe exit point under trailer',
            expectedResult: 'Exhaust should exit beyond trailer perimeter',
          },
          {
            instruction: 'Check exhaust pipe for any cracks or holes',
            expectedResult: 'Pipe intact with no damage',
          },
          {
            instruction: 'Verify exhaust extension is at least 1 inch past trailer edge',
            details: 'Per manufacturer requirement',
          },
          {
            instruction: 'With generator running, feel for exhaust leaks along pipe',
            details: 'Use hand near (not touching) pipe to feel for escaping gases',
            expectedResult: 'No exhaust felt except at pipe exit',
            warningNote: 'Any exhaust leak is life-threatening - do not accept',
          },
          {
            instruction: 'Verify no exhaust smell inside RV when generator running',
            expectedResult: 'Interior should be free of exhaust odor',
          },
          {
            instruction: 'Check CO detector is functioning while generator runs',
            expectedResult: 'CO detector should NOT alarm during normal operation',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 8: ELECTRICAL SYSTEMS
  // ==========================================
  {
    id: 'electrical',
    name: 'Electrical Systems',
    shortName: 'Electric',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'shore-power-test',
        title: 'Shore Power Connection Test',
        description: 'Connect and verify 50-amp shore power',
        location: 'Electrical pedestal / shore power inlet',
        videoReference: 'Power Cord - Connecting to 50-Amp Shore Power (Model G)',
        steps: [
          {
            instruction: 'Verify shore power pedestal is 50-amp service',
            details: 'Should have 4-prong 50A receptacle',
          },
          {
            instruction: 'Inspect RV shore power plug before connecting',
            expectedResult: 'Prongs straight and clean, no burns',
          },
          {
            instruction: 'Connect power cord to RV inlet first',
            details: 'Always connect RV side before pedestal',
            expectedResult: 'Plug seats fully with no gap',
          },
          {
            instruction: 'Connect to pedestal with breaker OFF',
          },
          {
            instruction: 'Turn pedestal breaker ON',
            expectedResult: 'Breaker stays on, no immediate trip',
          },
          {
            instruction: 'Inside RV, verify shore power indicator on OneControl',
            expectedResult: 'Should show Shore Power connected',
          },
          {
            instruction: 'Check voltage reading on Victron display',
            expectedResult: 'Should show 240V or two legs of ~120V each',
          }
        ]
      },
      {
        id: 'breaker-panel-main',
        title: 'Main 120V Breaker Panel',
        description: 'Inspect and test main AC breaker panel',
        location: 'Interior - typically near entry or bedroom closet',
        manufacturerNote: 'Owner\'s Manual Section 11D: 120 Volt AC System',
        steps: [
          {
            instruction: 'Locate main 120V breaker panel',
            details: 'May be behind a cabinet door or access panel',
          },
          {
            instruction: 'Open panel cover to view breakers',
          },
          {
            instruction: 'Verify main breaker is ON (50A)',
            expectedResult: 'Main breaker in ON position',
          },
          {
            instruction: 'Count individual circuit breakers',
            details: 'Note which circuits are for which systems (should be labeled)',
          },
          {
            instruction: 'Toggle each breaker OFF then ON to verify operation',
            expectedResult: 'Each breaker should click firmly in both positions',
          },
          {
            instruction: 'Verify no breakers are tripped (middle position)',
            expectedResult: 'All breakers fully ON or OFF, none in trip position',
          },
          {
            instruction: 'Close panel cover securely',
          }
        ]
      },
      {
        id: 'gfci-outlets',
        title: 'GFCI Outlet Testing',
        description: 'Test all GFCI protected outlets',
        location: 'Kitchen, bathroom, exterior locations',
        knownIssue: 'Known issue: Bathroom GFCI trips causing power loss to multiple outlets',
        steps: [
          {
            instruction: 'Locate bathroom GFCI outlet',
            details: 'Outlet with TEST and RESET buttons',
          },
          {
            instruction: 'Press TEST button on bathroom GFCI',
            expectedResult: 'Outlet should click and lose power',
          },
          {
            instruction: 'Press RESET button to restore power',
            expectedResult: 'Power restored, button stays in',
          },
          {
            instruction: 'Repeat test for kitchen GFCI outlet',
          },
          {
            instruction: 'Test exterior GFCI outlets',
            details: 'May be one or more on exterior',
          },
          {
            instruction: 'Plug a device into each outlet to verify power',
            expectedResult: 'Device receives power from each outlet',
          },
          {
            instruction: 'If any GFCI trips unexpectedly, note for follow-up',
            warningNote: 'Nuisance tripping is a known issue - document occurrences',
          }
        ]
      },
      {
        id: 'fuse-panel-12v',
        title: '12V DC Fuse Panel',
        description: 'Inspect 12-volt DC fuse panel',
        location: 'Near main breaker panel or converter',
        steps: [
          {
            instruction: 'Locate 12V DC fuse panel',
            details: 'May be integrated with converter or separate',
          },
          {
            instruction: 'Open fuse panel cover',
          },
          {
            instruction: 'Visually inspect all fuses for blown indicators',
            expectedResult: 'No blown fuses visible (broken element)',
          },
          {
            instruction: 'Check that fuse ratings match panel diagram',
            details: 'Fuse amperage should match what panel specifies',
          },
          {
            instruction: 'Verify spare fuses are present',
            details: 'Should be spare fuses in panel or nearby',
          },
          {
            instruction: 'Close panel securely',
          }
        ]
      },
      {
        id: 'victron-system',
        title: 'Victron Energy System',
        description: 'Check Victron components and display',
        location: 'Interior - various Victron component locations',
        videoReference: 'Electrical Systems - Solar, Generator, Shore Power, & Inverter General Overview',
        steps: [
          {
            instruction: 'Locate Victron Cerbo GX display/touchscreen',
            details: 'Central monitoring display for electrical system',
          },
          {
            instruction: 'Check display is powered and showing data',
            expectedResult: 'Display active with system information',
          },
          {
            instruction: 'Navigate to battery status screen',
            expectedResult: 'Should show battery voltage and state of charge',
          },
          {
            instruction: 'Check shore power input status',
            expectedResult: 'Should show AC input when connected',
          },
          {
            instruction: 'Verify solar input display (if in sunlight)',
            expectedResult: 'Should show solar watts/amps when sunny',
          },
          {
            instruction: 'Check for any error codes or warnings',
            expectedResult: 'No error messages displayed',
          },
          {
            instruction: 'Locate Victron inverter/charger unit',
            details: 'Large unit typically in basement or utility area',
          },
          {
            instruction: 'Verify inverter is showing normal status lights',
            expectedResult: 'Green indicators, no fault lights',
          }
        ]
      },
      {
        id: 'battery-bank',
        title: 'Lithium Battery Bank',
        description: 'Inspect battery bank and connections',
        location: 'Front compartment or dedicated battery bay',
        videoReference: 'How To Use The Advanced Lithium 100Ah & 300Ah Batteries',
        steps: [
          {
            instruction: 'Locate battery compartment',
            details: 'May have 300Ah lithium batteries',
          },
          {
            instruction: 'Inspect batteries for any swelling or damage',
            expectedResult: 'Battery cases should be flat and undamaged',
          },
          {
            instruction: 'Check battery terminal connections are tight',
            expectedResult: 'No loose or corroded terminals',
          },
          {
            instruction: 'Verify battery disconnect switch location',
            details: 'Should have main battery disconnect for storage',
          },
          {
            instruction: 'Toggle battery disconnect OFF then ON',
            expectedResult: 'Switch operates smoothly',
          },
          {
            instruction: 'Check battery monitor shows expected capacity',
            details: 'Rich Solar or Victron battery monitor',
            expectedResult: 'Should show reasonable state of charge',
          },
          {
            instruction: 'Verify batteries are charging when on shore power',
            expectedResult: 'Charge indicator should show active charging',
          }
        ]
      },
      {
        id: 'inverter-test',
        title: 'Inverter Operation Test',
        description: 'Test inverter powers 120V outlets without shore power',
        location: 'Disconnect from shore power for this test',
        steps: [
          {
            instruction: 'Ensure battery bank is adequately charged (>50%)',
          },
          {
            instruction: 'Disconnect shore power cord from pedestal',
          },
          {
            instruction: 'Verify inverter is set to ON/AUTO mode',
            details: 'Check Victron inverter switch or display',
          },
          {
            instruction: 'Wait 10 seconds for inverter to activate',
          },
          {
            instruction: 'Test a 120V outlet inside RV',
            details: 'Plug in a small device like phone charger',
            expectedResult: 'Device should receive power',
          },
          {
            instruction: 'Check Victron display shows inverter active',
            expectedResult: 'Inverting mode indicated',
          },
          {
            instruction: 'Test a higher draw item briefly (TV or microwave)',
            expectedResult: 'Inverter handles load without alarm',
          },
          {
            instruction: 'Reconnect shore power when testing complete',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 9: PLUMBING & WATER HEATER
  // ==========================================
  {
    id: 'plumbing',
    name: 'Plumbing & Water Systems',
    shortName: 'Plumbing',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'fresh-water-fill',
        title: 'Fresh Water System Fill',
        description: 'Fill fresh water tank and test system',
        location: 'Docking station / city water inlet',
        videoReference: 'Brinkley On-Command Docking & Utility Center',
        manufacturerNote: 'Owner\'s Manual Section 21: Plumbing Systems',
        steps: [
          {
            instruction: 'Locate docking station on driver side',
            details: 'Contains city water inlet, tank fill, and controls',
          },
          {
            instruction: 'Connect fresh water hose to city water inlet',
            details: 'Use a drinking water safe hose',
          },
          {
            instruction: 'Turn on water supply at source',
          },
          {
            instruction: 'Check for any leaks at inlet connection',
            expectedResult: 'No water spray or dripping',
          },
          {
            instruction: 'Go inside and monitor fresh tank level',
            details: 'Use OneControl panel or monitor panel',
          },
          {
            instruction: 'Fill tank to approximately 75% full',
            expectedResult: 'Tank level indicator rises',
          },
          {
            instruction: 'Turn off water and disconnect hose',
          }
        ]
      },
      {
        id: 'water-pump-test',
        title: 'Water Pump Operation',
        description: 'Test 12V water pump and pressure',
        location: 'Pass-through compartment / pump location',
        manufacturerNote: 'SeaFlo Water Pump - should build to 45 PSI',
        steps: [
          {
            instruction: 'Ensure fresh water tank has water in it',
          },
          {
            instruction: 'Turn ON water pump via OneControl or monitor panel',
          },
          {
            instruction: 'Listen for pump to run briefly then shut off',
            expectedResult: 'Pump should pressurize system then stop',
          },
          {
            instruction: 'Open a faucet inside the RV',
            expectedResult: 'Water should flow, pump kicks on',
          },
          {
            instruction: 'Close faucet and listen for pump to repressurize',
            expectedResult: 'Pump runs briefly then stops',
          },
          {
            instruction: 'Check that pump does not cycle on/off repeatedly',
            expectedResult: 'Should maintain pressure without cycling',
            warningNote: 'Constant cycling indicates leak in system',
          },
          {
            instruction: 'Leave pump on for 5 minutes and verify no cycling',
          }
        ]
      },
      {
        id: 'water-heater-interior',
        title: 'Water Heater - Interior Controls',
        description: 'Configure and test tankless water heater',
        location: 'Main bathroom - under sink controller',
        manufacturerNote: 'RVMP flexTemp Tankless - Owner\'s Manual Section 21I',
        knownIssue: 'Known issue: Slow/no hot water at kitchen sink - requires 50 PSI minimum pressure',
        videoReference: 'RVMP Hot water Heater Troubleshooting',
        steps: [
          {
            instruction: 'Locate water heater controller under main bathroom sink',
            details: 'Digital controller with temperature display',
          },
          {
            instruction: 'Press power button to turn controller ON',
            expectedResult: 'Display illuminates showing temperature setting',
          },
          {
            instruction: 'Note current temperature setting',
            details: 'Factory default is typically 115°F',
          },
          {
            instruction: 'Adjust temperature using UP/DOWN buttons',
            details: 'Range is 95°F to 123°F',
            expectedResult: 'Temperature adjusts on display',
          },
          {
            instruction: 'Set desired temperature (recommended 115-118°F)',
            warningNote: 'Higher temps increase scald risk',
          }
        ]
      },
      {
        id: 'water-heater-test',
        title: 'Water Heater - Hot Water Test',
        description: 'Test hot water at all fixtures',
        location: 'All faucets and shower',
        steps: [
          {
            instruction: 'Ensure propane is ON and water heater controller is ON',
          },
          {
            instruction: 'Open hot water at main bathroom sink',
            details: 'Let run for 30-60 seconds for water heater to fire',
          },
          {
            instruction: 'Listen for water heater burner to ignite',
            expectedResult: 'Should hear click and burner firing sound',
          },
          {
            instruction: 'Wait for water to reach hot temperature',
            expectedResult: 'Hot water should arrive within 1-2 minutes',
          },
          {
            instruction: 'Test hot water at kitchen sink',
            expectedResult: 'Hot water should flow (may take longer due to distance)',
          },
          {
            instruction: 'If kitchen hot water is slow, check water pressure',
            details: 'Known issue - needs minimum 50 PSI',
            warningNote: 'Document if hot water does not reach kitchen',
          },
          {
            instruction: 'Test hot water at shower',
            expectedResult: 'Hot water flows consistently',
          },
          {
            instruction: 'Test garage/rear bathroom if applicable',
            details: 'Your unit has second full bathroom',
          }
        ]
      },
      {
        id: 'toilet-operation',
        title: 'Toilet Operation',
        description: 'Test toilet flush and seal',
        location: 'Main bathroom',
        manufacturerNote: 'Owner\'s Manual Section 21S: Toilet',
        steps: [
          {
            instruction: 'Ensure water pump is ON and system pressurized',
          },
          {
            instruction: 'Open toilet bowl valve briefly to add water',
            details: 'Step on pedal partway to add water without flushing',
            expectedResult: 'Water fills bowl',
          },
          {
            instruction: 'Check that bowl holds water without seeping',
            expectedResult: 'Water level stays constant',
            warningNote: 'Leaking seal allows sewer gas into RV',
          },
          {
            instruction: 'Fully depress flush pedal',
            expectedResult: 'Toilet flushes completely with good water flow',
          },
          {
            instruction: 'Release pedal - valve should seal immediately',
            expectedResult: 'No sewer odor when sealed',
          },
          {
            instruction: 'Add water back to bowl and verify seal holds',
          },
          {
            instruction: 'Check black tank level increased on monitor',
            expectedResult: 'Black tank level should show increase',
          }
        ]
      },
      {
        id: 'shower-test',
        title: 'Shower Operation',
        description: 'Test shower, drain, and enclosure',
        location: 'Main bathroom - 42x30 shower',
        steps: [
          {
            instruction: 'Turn on shower water to test flow',
          },
          {
            instruction: 'Check shower head spray pattern',
            expectedResult: 'Even spray, no blocked jets',
          },
          {
            instruction: 'Verify hot and cold water mixing properly',
            expectedResult: 'Temperature adjusts smoothly',
          },
          {
            instruction: 'Let water run and observe drain',
            expectedResult: 'Water drains quickly, no pooling',
          },
          {
            instruction: 'Check shower door or curtain operation',
            expectedResult: 'Door/curtain seals properly',
          },
          {
            instruction: 'Inspect shower floor and walls for cracks',
            expectedResult: 'No cracks in fiberglass/acrylic',
          },
          {
            instruction: 'Check caulk seals at all edges',
            expectedResult: 'Continuous caulk, no gaps',
          },
          {
            instruction: 'Turn off water and verify drain clears',
          }
        ]
      },
      {
        id: 'sink-faucets',
        title: 'Sink Faucets Test',
        description: 'Test all sink faucets for operation',
        location: 'Kitchen and bathroom sinks',
        knownIssue: 'Known issue: Cold water crossover mixing into hot at bathroom faucet',
        steps: [
          {
            instruction: 'Test kitchen sink faucet - cold water',
            expectedResult: 'Good flow, no sputtering',
          },
          {
            instruction: 'Test kitchen sink faucet - hot water',
            expectedResult: 'Hot water arrives (may take 1-2 min)',
          },
          {
            instruction: 'Test bathroom sink faucet - cold water',
            expectedResult: 'Good flow, cold temperature',
          },
          {
            instruction: 'Test bathroom sink faucet - hot water',
            expectedResult: 'Hot water with no cold mixing',
            warningNote: 'Known crossover issue - document if cold mixes in',
          },
          {
            instruction: 'Check under each sink for any leaks',
            expectedResult: 'Connections dry, no dripping',
          },
          {
            instruction: 'Test sprayer on kitchen sink if equipped',
            expectedResult: 'Sprayer operates with good pressure',
          }
        ]
      },
      {
        id: 'exterior-shower',
        title: 'Exterior Shower',
        description: 'Test exterior shower operation',
        location: 'Exterior - typically passenger side',
        steps: [
          {
            instruction: 'Locate exterior shower compartment',
          },
          {
            instruction: 'Open compartment door',
          },
          {
            instruction: 'Turn on cold water',
            expectedResult: 'Water flows from exterior shower',
          },
          {
            instruction: 'Turn on hot water',
            expectedResult: 'Hot water arrives after brief wait',
          },
          {
            instruction: 'Check shower hose and head condition',
            expectedResult: 'Hose not cracked, head sprays evenly',
          },
          {
            instruction: 'Turn off and verify no drips',
          }
        ]
      },
      {
        id: 'tank-flush',
        title: 'Black Tank Flush Test',
        description: 'Test black tank rinse system',
        location: 'Docking station / sewer connection area',
        manufacturerNote: 'Owner\'s Manual Section 21L: Tank Flush',
        steps: [
          {
            instruction: 'Connect sewer hose to dump outlet',
            details: 'Open dump valves to empty tanks first',
          },
          {
            instruction: 'Connect fresh water hose to black tank flush inlet',
            details: 'Separate inlet from city water - labeled "Tank Flush"',
          },
          {
            instruction: 'Turn on water with dump valve open',
          },
          {
            instruction: 'Let rinse water flow through black tank',
            expectedResult: 'Water should exit clear through dump',
          },
          {
            instruction: 'Turn off rinse water',
          },
          {
            instruction: 'Verify tank level shows empty on monitor',
            expectedResult: 'Black tank should show empty',
          },
          {
            instruction: 'Close dump valves and disconnect hoses',
          }
        ]
      },
      {
        id: 'water-filter',
        title: 'Water Filtration System',
        description: 'Check triple-stage water filter',
        location: 'Pass-through compartment',
        manufacturerNote: 'CLM Products Water Filtration - Owner\'s Manual Section 21G',
        steps: [
          {
            instruction: 'Locate water filter housing in pass-through',
            details: 'Three canister filter system',
          },
          {
            instruction: 'Check filter housings are secure (not leaking)',
            expectedResult: 'Housings dry with no water stains',
          },
          {
            instruction: 'Note filter cartridge condition through clear housing',
            details: 'If sediment filter is brown, may need replacement',
          },
          {
            instruction: 'Verify bypass valves are in filter position (not bypass)',
            expectedResult: 'Water routes through filters',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 10: HVAC SYSTEMS
  // ==========================================
  {
    id: 'hvac',
    name: 'HVAC - Heating & Cooling',
    shortName: 'HVAC',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'ac-zone-1',
        title: 'Air Conditioner - Zone 1 (Front)',
        description: 'Test front bedroom AC and heat pump',
        location: 'Bedroom ceiling unit',
        videoReference: 'Heat Pumps Explained',
        steps: [
          {
            instruction: 'Access HVAC controls via OneControl panel',
          },
          {
            instruction: 'Select Zone 1 (Front/Bedroom)',
          },
          {
            instruction: 'Set mode to COOL',
          },
          {
            instruction: 'Set temperature lower than current interior temp',
          },
          {
            instruction: 'Listen for compressor to start on roof',
            expectedResult: 'Compressor should engage within 30 seconds',
          },
          {
            instruction: 'Verify cold air flowing from ceiling vents',
            expectedResult: 'Cool air blowing from vents',
          },
          {
            instruction: 'Set fan to HIGH and verify increased airflow',
          },
          {
            instruction: 'Switch to HEAT mode (heat pump)',
            expectedResult: 'System reverses to produce heat',
          },
          {
            instruction: 'Verify warm air from vents in heat mode',
            expectedResult: 'Warm air flowing',
          },
          {
            instruction: 'Turn off Zone 1',
          }
        ]
      },
      {
        id: 'ac-zone-2',
        title: 'Air Conditioner - Zone 2 (Main)',
        description: 'Test main living area AC and heat pump',
        location: 'Living room ceiling unit',
        steps: [
          {
            instruction: 'Select Zone 2 (Main Living) on OneControl',
          },
          {
            instruction: 'Set mode to COOL with low temperature',
          },
          {
            instruction: 'Verify compressor engages',
            expectedResult: 'Compressor starts on roof',
          },
          {
            instruction: 'Check cold air from living area ceiling vents',
            expectedResult: 'Cool air blowing throughout living area',
          },
          {
            instruction: 'Test heat pump mode',
            expectedResult: 'Warm air when in heat mode',
          },
          {
            instruction: 'Turn off Zone 2',
          }
        ]
      },
      {
        id: 'ac-zone-3',
        title: 'Air Conditioner - Zone 3 (Rear)',
        description: 'Test garage/rear AC and heat pump',
        location: 'Garage ceiling unit',
        steps: [
          {
            instruction: 'Select Zone 3 (Rear/Garage) on OneControl',
          },
          {
            instruction: 'Set mode to COOL',
          },
          {
            instruction: 'Verify compressor engages',
          },
          {
            instruction: 'Check cold air from garage ceiling vents',
            expectedResult: 'Cool air in garage area',
          },
          {
            instruction: 'Test heat pump mode',
          },
          {
            instruction: 'Turn off Zone 3',
          }
        ]
      },
      {
        id: 'furnace-test',
        title: 'Propane Furnace Test',
        description: 'Test LP furnace operation',
        location: 'Interior - ductwork throughout',
        manufacturerNote: 'Owner\'s Manual Section 17C: Furnace',
        steps: [
          {
            instruction: 'Ensure propane tanks are ON',
          },
          {
            instruction: 'Set thermostat to FURNACE/GAS mode on OneControl',
          },
          {
            instruction: 'Set temperature higher than current interior temp',
          },
          {
            instruction: 'Listen for furnace blower motor to start',
            expectedResult: 'Blower starts within 30-60 seconds',
          },
          {
            instruction: 'Wait for furnace burner to ignite',
            details: 'Should hear ignition click and burner fire',
            expectedResult: 'Burner fires and stays lit',
          },
          {
            instruction: 'Verify hot air flowing from floor vents',
            expectedResult: 'Warm to hot air from vents',
          },
          {
            instruction: 'Let furnace cycle - should shut off at set temp',
            expectedResult: 'Furnace cycles off when temp reached',
          },
          {
            instruction: 'Turn off furnace',
          }
        ]
      },
      {
        id: 'vent-fans',
        title: 'Bathroom Vent Fans',
        description: 'Test powered roof vent fans',
        location: 'Bathroom ceiling vents',
        steps: [
          {
            instruction: 'Locate bathroom vent fan controls',
            details: 'May be wall switch or OneControl',
          },
          {
            instruction: 'Turn on vent fan to LOW speed',
            expectedResult: 'Fan runs quietly',
          },
          {
            instruction: 'Increase to HIGH speed',
            expectedResult: 'Increased airflow, louder but not grinding',
          },
          {
            instruction: 'If equipped, test fan reverse (intake) mode',
          },
          {
            instruction: 'Turn off vent fan',
          },
          {
            instruction: 'Repeat for second bathroom vent if applicable',
          }
        ]
      },
      {
        id: 'fireplace-test',
        title: 'Electric Fireplace',
        description: 'Test electric fireplace operation',
        location: 'Living area - entertainment center',
        manufacturerNote: 'Owner\'s Manual Section 17D: Fireplace',
        steps: [
          {
            instruction: 'Locate fireplace controls',
            details: 'Remote or buttons on unit',
          },
          {
            instruction: 'Turn on fireplace flame effect',
            expectedResult: 'LED flame display activates',
          },
          {
            instruction: 'Adjust flame brightness',
            expectedResult: 'Brightness changes',
          },
          {
            instruction: 'Turn on fireplace heater',
            expectedResult: 'Warm air from fireplace unit',
          },
          {
            instruction: 'Set heater temperature if adjustable',
          },
          {
            instruction: 'Verify no unusual smells from heater',
            expectedResult: 'No burning smell',
          },
          {
            instruction: 'Turn off fireplace',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 11: APPLIANCES
  // ==========================================
  {
    id: 'appliances',
    name: 'Appliances',
    shortName: 'Appliances',
    color: 'var(--zone-interior)',
    items: [
      {
        id: 'refrigerator',
        title: 'GE Refrigerator',
        description: 'Test residential refrigerator operation',
        location: 'Kitchen - full-size refrigerator',
        videoReference: 'Refrigerator (GE) - General Operation & Overview',
        steps: [
          {
            instruction: 'Verify refrigerator is plugged in and powered',
            expectedResult: 'Interior light on when door opens',
          },
          {
            instruction: 'Check temperature display on front panel',
            details: 'May have separate fridge and freezer temps',
          },
          {
            instruction: 'Set desired temperature if adjustable',
            details: 'Fridge: 37°F, Freezer: 0°F typical',
          },
          {
            instruction: 'Feel for cold air in refrigerator section',
            expectedResult: 'Noticeably cold inside',
          },
          {
            instruction: 'Feel for cold air in freezer section',
            expectedResult: 'Very cold/frozen',
          },
          {
            instruction: 'Test ice maker operation if equipped',
            details: 'May need water connected',
            expectedResult: 'Ice maker cycles when water available',
          },
          {
            instruction: 'Check door seals close properly',
            expectedResult: 'Doors seal with slight suction',
          }
        ]
      },
      {
        id: 'microwave-convection',
        title: 'GE Microwave Convection Oven',
        description: 'Test microwave and convection modes',
        location: 'Kitchen - over range',
        videoReference: 'Microwave Convection Oven Air Fryer (GE) - General Operation',
        steps: [
          {
            instruction: 'Open microwave door and inspect interior',
            expectedResult: 'Clean interior, turntable present',
          },
          {
            instruction: 'Place microwave-safe cup of water inside',
          },
          {
            instruction: 'Set microwave for 30 seconds on HIGH',
          },
          {
            instruction: 'Start microwave',
            expectedResult: 'Microwave runs, turntable rotates',
          },
          {
            instruction: 'Verify water is warm after cycle',
            expectedResult: 'Water noticeably warmer',
          },
          {
            instruction: 'Test convection mode briefly',
            expectedResult: 'Fan activates, heating element warms',
          },
          {
            instruction: 'Test exhaust vent fan',
            expectedResult: 'Exhaust fan operates on all speeds',
          },
          {
            instruction: 'Test light function',
            expectedResult: 'Under-cabinet light illuminates',
          }
        ]
      },
      {
        id: 'range-oven',
        title: 'Propane Range & Oven',
        description: 'Test range burners and oven',
        location: 'Kitchen - LP range with oven',
        manufacturerNote: 'Owner\'s Manual Section 19H: Range Top With Oven',
        steps: [
          {
            instruction: 'Ensure propane is ON',
          },
          {
            instruction: 'Turn on range exhaust fan',
          },
          {
            instruction: 'Test front left burner ignition',
            details: 'Turn knob and listen for igniter clicking',
            expectedResult: 'Burner ignites within 5 seconds',
          },
          {
            instruction: 'Adjust flame from low to high',
            expectedResult: 'Flame adjusts smoothly without extinguishing',
          },
          {
            instruction: 'Turn off and test remaining burners',
            expectedResult: 'All burners ignite properly',
          },
          {
            instruction: 'Turn on oven - set to 350°F',
            details: 'Turn knob to desired temperature',
          },
          {
            instruction: 'Listen for oven burner to ignite',
            expectedResult: 'Oven burner fires within 30 seconds',
          },
          {
            instruction: 'Wait 5 minutes and verify oven warming',
            expectedResult: 'Oven interior noticeably warm',
          },
          {
            instruction: 'Turn off oven',
          }
        ]
      },
      {
        id: 'dishwasher-prep',
        title: 'Dishwasher Prep',
        description: 'Verify dishwasher connections if prepped',
        location: 'Kitchen - under counter space',
        steps: [
          {
            instruction: 'Locate dishwasher prep location in cabinet',
            details: 'Should have water and drain connections',
          },
          {
            instruction: 'Verify water supply valve present',
            expectedResult: 'Supply valve accessible',
          },
          {
            instruction: 'Check drain connection point',
            expectedResult: 'Drain stub-out present',
          },
          {
            instruction: 'Verify electrical outlet in cabinet',
            expectedResult: 'Outlet available for dishwasher',
          }
        ]
      },
      {
        id: 'washer-dryer-prep',
        title: 'Washer/Dryer Prep - Bedroom',
        description: 'Verify W/D hookups in master bedroom',
        location: 'Master bedroom closet area',
        manufacturerNote: 'Owner\'s Manual Section 19I: Washer / Dryer Prep',
        steps: [
          {
            instruction: 'Locate washer/dryer prep area',
            details: 'Typically in bedroom closet',
          },
          {
            instruction: 'Verify hot and cold water supply valves',
            expectedResult: 'Both supply valves present',
          },
          {
            instruction: 'Check drain connection',
            expectedResult: 'Drain outlet accessible',
          },
          {
            instruction: 'Verify dryer vent routing',
            expectedResult: 'Vent duct routed to exterior',
          },
          {
            instruction: 'Check electrical outlets for washer and dryer',
            details: 'May need 120V and/or 240V depending on appliances',
          }
        ]
      },
      {
        id: 'exterior-fridge',
        title: 'Exterior Refrigerator',
        description: 'Test outdoor refrigerator',
        location: 'Exterior - patio/garage area',
        videoReference: 'Exterior Refrigerator - General Operation & Overview',
        steps: [
          {
            instruction: 'Locate exterior refrigerator compartment',
          },
          {
            instruction: 'Open compartment and verify refrigerator is powered',
            expectedResult: 'Interior light activates',
          },
          {
            instruction: 'Feel for cold temperature inside',
            expectedResult: 'Cool to cold interior',
          },
          {
            instruction: 'Check door seal',
            expectedResult: 'Door seals properly',
          },
          {
            instruction: 'Adjust temperature if needed',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 12: INTERIOR - LIVING & KITCHEN
  // ==========================================
  {
    id: 'interior-living',
    name: 'Interior - Living & Kitchen',
    shortName: 'Living',
    color: 'var(--zone-interior)',
    items: [
      {
        id: 'living-slideout-interior',
        title: 'Living Room Slide Interior',
        description: 'Check slide room floor, walls, and furniture',
        location: 'Main living area - slide room',
        steps: [
          {
            instruction: 'With slide extended, walk entire slide floor',
            expectedResult: 'Floor solid, no soft spots or flexing',
          },
          {
            instruction: 'Check transition from main floor to slide floor',
            expectedResult: 'Smooth transition, no trip hazard',
          },
          {
            instruction: 'Inspect carpet or flooring for damage',
            expectedResult: 'Flooring intact with no tears or lifting',
          },
          {
            instruction: 'Check slide room walls for any damage',
            expectedResult: 'Walls undamaged, panels secure',
          },
          {
            instruction: 'Verify windows in slide room seal properly',
          }
        ]
      },
      {
        id: 'u-sofa',
        title: 'U-Sofa with Recliners',
        description: 'Test powered L-sofa with 4 recliners',
        location: 'Living room - in slide',
        videoReference: 'U-Sofa - General Operation (Model G)',
        steps: [
          {
            instruction: 'Locate recliner controls on each seat',
            details: 'Buttons on side of each recliner position',
          },
          {
            instruction: 'Test recliner 1 - press recline button',
            expectedResult: 'Footrest extends, back reclines smoothly',
          },
          {
            instruction: 'Return recliner 1 to upright',
            expectedResult: 'Returns to seated position',
          },
          {
            instruction: 'Test recliners 2, 3, and 4 same way',
            expectedResult: 'All recliners operate properly',
          },
          {
            instruction: 'Check USB charging ports at each position',
            expectedResult: 'USB ports provide power',
          },
          {
            instruction: 'Inspect upholstery for any damage or stains',
            expectedResult: 'Fabric/leather clean and undamaged',
          },
          {
            instruction: 'Check cup holders and storage compartments',
          }
        ]
      },
      {
        id: 'tv-main',
        title: '65" TV - Main Living',
        description: 'Test living area television',
        location: 'Living room - entertainment center',
        videoReference: 'TV (Phillips) & Audio System - TV Audio Through Interior Speakers',
        steps: [
          {
            instruction: 'Turn on main TV using remote or power button',
            expectedResult: 'TV powers on and displays',
          },
          {
            instruction: 'Check TV mount is secure',
            expectedResult: 'No wobble or looseness',
          },
          {
            instruction: 'Test input selection (HDMI ports)',
          },
          {
            instruction: 'Verify audio output through Rockford Fosgate system',
            expectedResult: 'Audio plays through interior speakers',
          },
          {
            instruction: 'Test streaming apps if connected to WiFi',
          },
          {
            instruction: 'Turn off TV',
          }
        ]
      },
      {
        id: 'kitchen-island',
        title: 'Kitchen Island & Flip-Up Counter',
        description: 'Inspect island and countertop extension',
        location: 'Kitchen - peninsula island',
        referenceImageUrl: G3970_IMAGES.kitchen.islandCabinets,
        referenceImageCaption: 'Kitchen island with lower cabinet storage',
        videoReference: 'Flip-Up Island Countertop - Operation Overview',
        steps: [
          {
            instruction: 'Inspect main island countertop surface',
            expectedResult: 'Surface undamaged, seams sealed',
          },
          {
            instruction: 'Test flip-up counter extension',
            details: 'Should fold up for additional counter space',
            expectedResult: 'Extension locks in up position',
          },
          {
            instruction: 'Fold extension back down',
            expectedResult: 'Folds flat against island',
          },
          {
            instruction: 'Check all cabinet doors and drawers in island',
            expectedResult: 'Doors close properly with soft-close',
          },
          {
            instruction: 'Verify sink and faucet operation',
          }
        ]
      },
      {
        id: 'cabinet-inspection',
        title: 'Kitchen Cabinets & Pantry',
        description: 'Check all kitchen storage',
        location: 'Kitchen - upper and lower cabinets',
        videoReference: 'Pull-Out Pantry - Operation & Features Overview',
        steps: [
          {
            instruction: 'Open each upper cabinet door',
            expectedResult: 'Doors open smoothly, hinges tight',
          },
          {
            instruction: 'Check cabinet interiors for damage',
            expectedResult: 'Shelves secure, no water damage',
          },
          {
            instruction: 'Close doors - verify soft-close operation',
            expectedResult: 'Doors close gently without slamming',
          },
          {
            instruction: 'Open each lower cabinet and drawer',
            expectedResult: 'Drawers glide smoothly',
          },
          {
            instruction: 'Test pull-out pantry',
            expectedResult: 'Pantry extends fully on slides',
          },
          {
            instruction: 'Check pull-down drawers if equipped',
            details: 'Utensil and knife rack pull-downs',
            expectedResult: 'Pull-down mechanism operates smoothly',
          }
        ]
      },
      {
        id: 'lighting-living',
        title: 'Interior Lighting - Living/Kitchen',
        description: 'Test all lights in main living area',
        location: 'Living room and kitchen',
        videoReference: 'Interior Lighting - Overview (Model G)',
        steps: [
          {
            instruction: 'Use OneControl to turn on all living room lights',
            expectedResult: 'All ceiling lights illuminate',
          },
          {
            instruction: 'Test dimming function on dimmable lights',
            expectedResult: 'Lights dim smoothly',
          },
          {
            instruction: 'Test under-cabinet lighting in kitchen',
            expectedResult: 'Under-cabinet LEDs work',
          },
          {
            instruction: 'Check accent lighting if equipped',
          },
          {
            instruction: 'Test light switches at entry door',
            expectedResult: 'Switches control appropriate lights',
          },
          {
            instruction: 'Turn off all lights using OneControl',
          }
        ]
      },
      {
        id: 'onecontrol-panel',
        title: 'OneControl Panel Operation',
        description: 'Test main control panel functions',
        location: 'Entry hallway - touch panel',
        videoReference: 'Control Panel - Brinkley Smart-Command Center - OneControl Panel General Operation',
        steps: [
          {
            instruction: 'Wake OneControl panel by pressing button below screen',
            expectedResult: 'Panel illuminates and displays',
          },
          {
            instruction: 'Navigate through main menu screens',
            expectedResult: 'Touch response accurate, no lag',
          },
          {
            instruction: 'Check tank level display',
            expectedResult: 'Fresh, gray, black levels shown',
          },
          {
            instruction: 'Check battery voltage display',
            expectedResult: 'Voltage shown (should be 12-14V)',
          },
          {
            instruction: 'Test slide controls from panel',
          },
          {
            instruction: 'Test light controls from panel',
          },
          {
            instruction: 'Test HVAC controls from panel',
          },
          {
            instruction: 'Verify OneControl app pairs with phone',
            videoReference: 'Control Panel - Brinkley Smart-Command Center - Pairing Phone',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 13: INTERIOR - BEDROOM & BATHROOM
  // ==========================================
  {
    id: 'interior-bedroom',
    name: 'Interior - Bedroom & Bathroom',
    shortName: 'Bedroom',
    color: 'var(--zone-interior)',
    items: [
      {
        id: 'bedroom-slide-interior',
        title: 'Bedroom Slide Interior',
        description: 'Check bedroom slide room condition',
        location: 'Master bedroom - slide room',
        steps: [
          {
            instruction: 'With slide extended, inspect slide floor',
            expectedResult: 'Floor solid, no soft spots',
          },
          {
            instruction: 'Check floor transition at slide edge',
            expectedResult: 'Smooth transition, no gaps',
          },
          {
            instruction: 'Inspect slide room walls',
            expectedResult: 'Walls undamaged',
          },
          {
            instruction: 'Check windows in slide room',
            expectedResult: 'Windows operate and seal properly',
          }
        ]
      },
      {
        id: 'queen-bed',
        title: 'Queen Bed & Storage',
        description: 'Check queen mattress and under-bed storage',
        location: 'Master bedroom',
        manufacturerNote: 'Your unit has queen (not king) per your configuration',
        steps: [
          {
            instruction: 'Lift mattress to check bed platform',
            expectedResult: 'Platform solid with no damage',
          },
          {
            instruction: 'Check under-bed storage access',
            details: 'May have lift mechanism or drawers',
            expectedResult: 'Storage accessible and functional',
          },
          {
            instruction: 'Inspect mattress for damage or stains',
            expectedResult: 'Mattress clean and undamaged',
          },
          {
            instruction: 'Check headboard mounting',
            expectedResult: 'Headboard securely attached',
          }
        ]
      },
      {
        id: 'bedroom-dresser',
        title: 'Bedroom Dresser',
        description: 'Test dresser drawers and storage',
        location: 'Master bedroom',
        steps: [
          {
            instruction: 'Open each dresser drawer',
            expectedResult: 'Drawers glide smoothly',
          },
          {
            instruction: 'Check drawer alignment',
            expectedResult: 'Drawers close flush',
          },
          {
            instruction: 'Verify soft-close operation',
            expectedResult: 'Drawers close gently',
          },
          {
            instruction: 'Check any cabinet doors',
            expectedResult: 'Doors operate properly',
          }
        ]
      },
      {
        id: 'bedroom-closet',
        title: 'Walk-In Closet',
        description: 'Check closet storage and systems',
        location: 'Master bedroom - walk-in closet',
        steps: [
          {
            instruction: 'Open closet door',
            expectedResult: 'Door opens smoothly',
          },
          {
            instruction: 'Check closet rod for secure mounting',
            expectedResult: 'Rod supports weight without flexing',
          },
          {
            instruction: 'Inspect shelving',
            expectedResult: 'Shelves secure and level',
          },
          {
            instruction: 'Check closet lighting',
            expectedResult: 'Light activates when door opens',
          },
          {
            instruction: 'Verify W/D prep connections if in closet',
          }
        ]
      },
      {
        id: 'bedroom-tv',
        title: 'Bedroom TV',
        description: 'Test bedroom television',
        location: 'Master bedroom',
        steps: [
          {
            instruction: 'Turn on bedroom TV',
            expectedResult: 'TV powers on and displays',
          },
          {
            instruction: 'Check TV mount is secure',
            expectedResult: 'No movement or wobble',
          },
          {
            instruction: 'Test audio output',
          },
          {
            instruction: 'Turn off TV',
          }
        ]
      },
      {
        id: 'bathroom-main',
        title: 'Main Bathroom Complete',
        description: 'Full inspection of main bathroom',
        location: 'Main bathroom off hallway',
        referenceImageUrl: G3970_IMAGES.bathroom.main,
        referenceImageCaption: 'Main bathroom with porcelain toilet and shower',
        steps: [
          {
            instruction: 'Check bathroom door operation',
            expectedResult: 'Door opens, closes, and latches properly',
          },
          {
            instruction: 'Inspect bathroom flooring',
            expectedResult: 'No soft spots, water damage, or lifting',
          },
          {
            instruction: 'Check vanity cabinet doors and drawers',
            expectedResult: 'All operate smoothly',
          },
          {
            instruction: 'Inspect mirror and medicine cabinet',
            expectedResult: 'Mirror undamaged, cabinet functional',
          },
          {
            instruction: 'Test bathroom lighting',
            expectedResult: 'All lights function',
          },
          {
            instruction: 'Check exhaust fan operation',
            expectedResult: 'Fan operates on all speeds',
          },
          {
            instruction: 'Inspect linen pull-out closet',
            expectedResult: 'Pull-out extends smoothly',
          }
        ]
      },
      {
        id: 'lighting-bedroom',
        title: 'Bedroom & Bathroom Lighting',
        description: 'Test all lights in bedroom/bathroom',
        location: 'Bedroom and bathroom',
        steps: [
          {
            instruction: 'Test bedroom ceiling light',
            expectedResult: 'Light operates',
          },
          {
            instruction: 'Test reading lights if equipped',
            expectedResult: 'Both bedside lights work',
          },
          {
            instruction: 'Test closet lighting',
          },
          {
            instruction: 'Test bathroom vanity lights',
            expectedResult: 'All vanity lights illuminate',
          },
          {
            instruction: 'Test bathroom ceiling light',
          },
          {
            instruction: 'Check night light function if equipped',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 14: GARAGE & REAR BATHROOM
  // ==========================================
  {
    id: 'garage',
    name: 'Garage & Rear Bathroom',
    shortName: 'Garage',
    color: 'var(--zone-interior)',
    items: [
      {
        id: 'double-queens',
        title: 'Double Queen Beds',
        description: 'Check both garage queen beds',
        location: 'Garage - your double queen configuration',
        manufacturerNote: 'Your unit has double queens instead of HappiJac',
        steps: [
          {
            instruction: 'Inspect first queen bed frame and mattress',
            expectedResult: 'Frame solid, mattress undamaged',
          },
          {
            instruction: 'Check mounting/support system',
            expectedResult: 'Beds securely mounted',
          },
          {
            instruction: 'Inspect second queen bed frame and mattress',
            expectedResult: 'Frame solid, mattress undamaged',
          },
          {
            instruction: 'Verify both beds are accessible',
            expectedResult: 'Can access both beds easily',
          },
          {
            instruction: 'Check any storage under or around beds',
          }
        ]
      },
      {
        id: 'garage-floor',
        title: 'Garage Floor & Walls',
        description: 'Inspect garage flooring and walls',
        location: 'Garage - 11\' flex space',
        referenceImageUrl: G3970_IMAGES.garage.tieDownTracks,
        referenceImageCaption: 'Garage floor with tie-down tracks',
        steps: [
          {
            instruction: 'Walk entire garage floor',
            expectedResult: 'Floor solid with no soft spots',
          },
          {
            instruction: 'Check floor coating/material condition',
            expectedResult: 'No damage, peeling, or lifting',
          },
          {
            instruction: 'Inspect tie-down D-rings if equipped',
            expectedResult: 'D-rings secure and functional',
          },
          {
            instruction: 'Check garage walls for damage',
            expectedResult: 'Walls undamaged',
          },
          {
            instruction: 'Verify lockable dovetail storage access',
            expectedResult: 'Storage compartments accessible and lock',
          }
        ]
      },
      {
        id: 'rear-bathroom',
        title: 'Rear Full Bathroom',
        description: 'Check second full bathroom in garage',
        location: 'Garage - rear bathroom',
        manufacturerNote: 'G3970 unique feature - second full bath with shower',
        steps: [
          {
            instruction: 'Check bathroom door operation',
            expectedResult: 'Door operates and latches properly',
          },
          {
            instruction: 'Test toilet operation',
            expectedResult: 'Toilet flushes and seals',
          },
          {
            instruction: 'Test sink faucet - hot and cold',
            expectedResult: 'Both hot and cold water flow',
          },
          {
            instruction: 'Test shower operation',
            expectedResult: 'Shower works with good pressure',
          },
          {
            instruction: 'Check drain function',
            expectedResult: 'Water drains quickly',
          },
          {
            instruction: 'Test exhaust fan',
            expectedResult: 'Fan operates',
          },
          {
            instruction: 'Inspect flooring and walls',
            expectedResult: 'No damage or water staining',
          }
        ]
      },
      {
        id: 'garage-lighting',
        title: 'Garage Lighting',
        description: 'Test garage area lighting',
        location: 'Garage interior',
        steps: [
          {
            instruction: 'Turn on main garage ceiling lights',
            expectedResult: 'Lights illuminate garage',
          },
          {
            instruction: 'Test any accent or task lighting',
          },
          {
            instruction: 'Check patio door lights when ramp down',
          },
          {
            instruction: 'Turn off all lights',
          }
        ]
      },
      {
        id: 'garage-electrical',
        title: 'Garage Electrical Outlets',
        description: 'Test garage outlets and charging',
        location: 'Garage - various outlet locations',
        steps: [
          {
            instruction: 'Locate 120V outlets in garage',
          },
          {
            instruction: 'Test each outlet with device',
            expectedResult: 'All outlets provide power',
          },
          {
            instruction: 'Check GFCI protection for garage outlets',
          },
          {
            instruction: 'Test any 12V/USB outlets',
            expectedResult: 'USB ports provide power',
          }
        ]
      },
      {
        id: 'patio-rails',
        title: 'Patio Rails & Setup',
        description: 'Test patio rail and cable system',
        location: 'Rear - ramp door patio mode',
        steps: [
          {
            instruction: 'Lower ramp door to patio position',
          },
          {
            instruction: 'Install patio rails if provided',
            expectedResult: 'Rails mount securely',
          },
          {
            instruction: 'Check rail stability when installed',
            expectedResult: 'Rails do not wobble or flex',
          },
          {
            instruction: 'Raise ramp and verify rails stow properly',
          }
        ]
      }
    ]
  },

  // ==========================================
  // ZONE 15: FINAL SAFETY CHECKS
  // ==========================================
  {
    id: 'safety-final',
    name: 'Final Safety Checks',
    shortName: 'Safety',
    color: 'var(--zone-safety)',
    items: [
      {
        id: 'smoke-detector',
        title: 'Smoke Detector Test',
        description: 'Test smoke alarm operation',
        location: 'Interior ceiling - near bedroom',
        manufacturerNote: 'Owner\'s Manual Section 4E: Smoke Alarm',
        steps: [
          {
            instruction: 'Locate smoke detector(s) inside RV',
            details: 'Typically in hallway or near bedroom',
          },
          {
            instruction: 'Press TEST button on smoke detector',
            expectedResult: 'Loud alarm sounds',
          },
          {
            instruction: 'Verify alarm is audible throughout RV',
          },
          {
            instruction: 'Release button - alarm should stop',
          },
          {
            instruction: 'Check detector installation date',
            details: 'Usually on back of unit',
            expectedResult: 'Detector should be less than 10 years old',
          }
        ]
      },
      {
        id: 'co-detector',
        title: 'Carbon Monoxide Detector Test',
        description: 'Test CO alarm operation',
        location: 'Interior - near sleeping area',
        manufacturerNote: 'Owner\'s Manual Section 4F: Carbon Monoxide (CO)',
        steps: [
          {
            instruction: 'Locate CO detector inside RV',
          },
          {
            instruction: 'Press TEST button on CO detector',
            expectedResult: 'Alarm sounds indicating detector works',
          },
          {
            instruction: 'Verify green LED indicates normal operation',
          },
          {
            instruction: 'Check detector date code',
            expectedResult: 'Detector less than 7 years old',
          }
        ]
      },
      {
        id: 'propane-detector',
        title: 'Propane (LP) Gas Detector Test',
        description: 'Test LP gas alarm operation',
        location: 'Interior - low near floor',
        manufacturerNote: 'Owner\'s Manual Section 4G: Propane (LP) Gas Alarm',
        steps: [
          {
            instruction: 'Locate propane detector inside RV',
            details: 'Usually low on wall since propane sinks',
          },
          {
            instruction: 'Press TEST button on LP detector',
            expectedResult: 'Alarm sounds indicating detector works',
          },
          {
            instruction: 'Verify normal operation indicator',
          }
        ]
      },
      {
        id: 'fire-extinguisher',
        title: 'Fire Extinguisher',
        description: 'Check fire extinguisher presence and charge',
        location: 'Interior - near entry or kitchen',
        manufacturerNote: 'Owner\'s Manual Section 4C: Fire Safety',
        steps: [
          {
            instruction: 'Locate fire extinguisher inside RV',
            expectedResult: 'Extinguisher present and accessible',
          },
          {
            instruction: 'Check pressure gauge',
            expectedResult: 'Needle in green "charged" zone',
          },
          {
            instruction: 'Verify extinguisher is mounted securely',
            expectedResult: 'Bracket holds extinguisher firmly',
          },
          {
            instruction: 'Check extinguisher date for expiration',
            details: 'Usually service every 6 years, replace at 12',
          },
          {
            instruction: 'Verify safety pin and tamper seal intact',
            expectedResult: 'Pin and seal in place (unused)',
          }
        ]
      },
      {
        id: 'egress-windows',
        title: 'Emergency Egress Windows',
        description: 'Test emergency exit windows',
        location: 'Bedroom and/or other locations',
        manufacturerNote: 'Owner\'s Manual Section 4D: Emergency Egress Windows',
        steps: [
          {
            instruction: 'Locate emergency egress window(s)',
            details: 'Should be marked with red release handle',
          },
          {
            instruction: 'Note instructions on window or nearby',
          },
          {
            instruction: 'Test release mechanism (if safe to do so)',
            details: 'May have squeeze and push release',
            expectedResult: 'Window opens fully for exit',
          },
          {
            instruction: 'Verify opening is large enough for egress',
          },
          {
            instruction: 'Close and secure window',
          }
        ]
      },
      {
        id: 'breakaway-system',
        title: 'Breakaway System Final Check',
        description: 'Verify breakaway braking system',
        location: 'Front - hitch area',
        steps: [
          {
            instruction: 'Verify breakaway switch is connected to battery',
          },
          {
            instruction: 'Check breakaway battery charge',
            details: 'May have charge indicator',
            expectedResult: 'Battery should be charged',
          },
          {
            instruction: 'Inspect breakaway cable condition',
            expectedResult: 'Cable not frayed or damaged',
          },
          {
            instruction: 'Verify cable properly routes to tow vehicle',
          }
        ]
      },
      {
        id: 'documentation-check',
        title: 'Documentation & Recalls',
        description: 'Verify all documentation and recall compliance',
        location: 'N/A - paperwork',
        steps: [
          {
            instruction: 'Verify you received Owner\'s Manual',
          },
          {
            instruction: 'Verify you received Warranty Guide',
          },
          {
            instruction: 'Verify appliance manuals are included',
          },
          {
            instruction: 'RECALL: Verify entry steps recall (REC-2502) completed',
            warningNote: 'Must have documentation of recall completion',
          },
          {
            instruction: 'RECALL: Verify solar controller recall (25V042000) completed',
            warningNote: 'Must have documentation of recall completion',
          },
          {
            instruction: 'Get copies of all recall completion documentation',
          },
          {
            instruction: 'Verify VIN matches all documentation',
          },
          {
            instruction: 'Note any open issues for dealer follow-up',
          }
        ]
      }
    ]
  }
];

// Helper functions
export function getAllItemsFlat(): Array<{ zone: InspectionZone; item: InspectionItem; globalIndex: number }> {
  const items: Array<{ zone: InspectionZone; item: InspectionItem; globalIndex: number }> = [];
  let globalIndex = 0;
  
  for (const zone of ZONES) {
    for (const item of zone.items) {
      items.push({ zone, item, globalIndex });
      globalIndex++;
    }
  }
  
  return items;
}

export function getAllItems(): InspectionItem[] {
  const items: InspectionItem[] = [];
  for (const zone of ZONES) {
    for (const item of zone.items) {
      items.push(item);
    }
  }
  return items;
}

export function getItemById(id: string): { zone: InspectionZone; item: InspectionItem } | null {
  for (const zone of ZONES) {
    const item = zone.items.find(i => i.id === id);
    if (item) {
      return { zone, item };
    }
  }
  return null;
}

export function getTotalItemCount(): number {
  return ZONES.reduce((acc, zone) => acc + zone.items.length, 0);
}

export function getTotalStepCount(): number {
  return ZONES.reduce((acc, zone) => 
    acc + zone.items.reduce((itemAcc, item) => itemAcc + item.steps.length, 0), 0);
}
