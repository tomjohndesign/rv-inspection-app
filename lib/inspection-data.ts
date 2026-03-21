export type InspectionStatus = 'pending' | 'good' | 'concern' | 'fail';

export interface InspectionItem {
  id: string;
  title: string;
  description: string;
  guidance: string;
  knownIssue?: string;
  checkPoints: string[];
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

export const ZONES: InspectionZone[] = [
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
        guidance: 'Check all mounting bolts are torqued properly. Look for any cracks or stress marks in the coupler.',
        checkPoints: [
          'Coupler opens and closes smoothly',
          'Locking mechanism engages fully',
          'Safety chain anchor points secure',
          'No visible cracks or damage'
        ]
      },
      {
        id: 'front-cap',
        title: 'Front Cap',
        description: 'Check front cap for damage and seals',
        guidance: 'Look for cracks, delamination, and proper seal around all edges. Check for water intrusion signs.',
        checkPoints: [
          'No cracks or stress marks',
          'Sealant intact around edges',
          'Clearance lights working',
          'No delamination visible'
        ]
      },
      {
        id: 'landing-gear',
        title: 'Landing Gear',
        description: 'Test electric landing gear operation',
        guidance: 'Operate fully up and down. Listen for unusual sounds. Check for smooth operation.',
        checkPoints: [
          'Extends fully without strain',
          'Retracts fully',
          'No unusual noises',
          'Pads seat level on ground'
        ]
      }
    ]
  },
  {
    id: 'exterior-driver',
    name: 'Exterior - Driver Side',
    shortName: 'Driver',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'entry-door',
        title: 'Entry Door',
        description: 'Check entry door operation and seals',
        guidance: 'Door should open/close smoothly without binding. Check all seals for gaps.',
        knownIssue: 'RECALL REC-2502: Entry steps mounting bolts may loosen. Verify steps are secure.',
        checkPoints: [
          'Door opens/closes smoothly',
          'Deadbolt engages properly',
          'Screen door operates correctly',
          'Weather seals intact',
          'Entry steps secure (recall item)'
        ]
      },
      {
        id: 'slide-1-driver',
        title: 'Living Room Slide',
        description: 'Test slide operation and toppers',
        guidance: 'Extend and retract fully. Check slide topper for proper tension and no tears.',
        checkPoints: [
          'Extends/retracts smoothly',
          'Slide topper rolls correctly',
          'No binding or hesitation',
          'Seals contact properly when closed',
          'Floor transition smooth'
        ]
      },
      {
        id: 'compartments-driver',
        title: 'Storage Compartments',
        description: 'Check all driver side compartments',
        guidance: 'Open each compartment. Check latches, hinges, and interior for damage or debris.',
        checkPoints: [
          'All latches operate correctly',
          'Doors align properly',
          'No damage to compartment interiors',
          'Weather seals intact'
        ]
      },
      {
        id: 'awning-main',
        title: 'Main Patio Awning',
        description: 'Extend and test main awning',
        guidance: 'Fully extend awning. Check fabric for tears, arms for proper operation, LED lights if equipped.',
        checkPoints: [
          'Extends fully without hesitation',
          'Fabric has no tears or stains',
          'LED lights functional',
          'Retracts and secures properly'
        ]
      }
    ]
  },
  {
    id: 'exterior-passenger',
    name: 'Exterior - Passenger Side',
    shortName: 'Pass',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'slide-bedroom',
        title: 'Bedroom Slide',
        description: 'Test bedroom slide operation',
        guidance: 'Extend and retract. Check topper tension and seals.',
        checkPoints: [
          'Extends/retracts smoothly',
          'Slide topper functions correctly',
          'Seals make good contact',
          'No unusual noises'
        ]
      },
      {
        id: 'compartments-pass',
        title: 'Pass-Through Storage',
        description: 'Check pass-through compartments',
        guidance: 'Large pass-through should open from both sides. Check for alignment.',
        checkPoints: [
          'Opens from both sides',
          'Proper alignment when closed',
          'Interior clean and undamaged',
          'Lights working if equipped'
        ]
      },
      {
        id: 'windows-pass',
        title: 'Passenger Windows',
        description: 'Check double-pane windows',
        guidance: 'Your double-pane windows should show no condensation between panes. Check seals and operation.',
        checkPoints: [
          'No condensation between panes',
          'Open/close smoothly',
          'Screens intact',
          'Seals not dry or cracked'
        ]
      }
    ]
  },
  {
    id: 'exterior-rear',
    name: 'Exterior - Rear & Garage',
    shortName: 'Rear',
    color: 'var(--zone-garage)',
    items: [
      {
        id: 'ramp-door',
        title: 'Garage Ramp Door',
        description: 'Test ramp door operation',
        guidance: 'Lower and raise ramp. Check cable condition, spring assist, and patio door seal.',
        checkPoints: [
          'Lowers smoothly with spring assist',
          'Cable guides properly',
          'Raises and latches securely',
          'Patio door seal intact when closed'
        ]
      },
      {
        id: 'patio-doors',
        title: 'Rear Patio Doors',
        description: 'Check party deck patio doors',
        guidance: 'Both doors should open outward smoothly. Check glass and seals.',
        checkPoints: [
          'Both doors open/close smoothly',
          'Locks engage properly',
          'Glass has no chips or cracks',
          'Weather seals intact'
        ]
      },
      {
        id: 'rear-awning',
        title: 'Rear Awning',
        description: 'Test rear patio awning',
        guidance: 'Extend awning over party deck area. Check operation and fabric.',
        checkPoints: [
          'Extends fully',
          'Fabric undamaged',
          'Retracts properly',
          'Mounts secure'
        ]
      },
      {
        id: 'fuel-station',
        title: 'Fuel Station',
        description: 'Check generator fuel system',
        guidance: 'Inspect fuel fill, vent, and connections. Check for any fuel smell.',
        checkPoints: [
          'Fuel fill cap seats properly',
          'No fuel smell or leaks',
          'Fuel lines visible look good',
          'Fuel gauge reads correctly'
        ]
      }
    ]
  },
  {
    id: 'roof',
    name: 'Roof & AC Units',
    shortName: 'Roof',
    color: 'var(--zone-exterior)',
    items: [
      {
        id: 'roof-membrane',
        title: 'Roof Membrane',
        description: 'Inspect entire roof surface',
        guidance: 'Walk the roof carefully. Look for punctures, lifted seams, and proper sealant.',
        checkPoints: [
          'No punctures or tears',
          'All seams properly sealed',
          'No pooling water areas',
          'Dicor sealant intact at all penetrations'
        ]
      },
      {
        id: 'ac-units',
        title: 'AC Units (3x)',
        description: 'Check all three AC units',
        guidance: 'Inspect shrouds for damage. Units will be tested during systems check inside.',
        checkPoints: [
          'All shrouds intact',
          'No visible damage',
          'Mounting secure',
          'Condensate drain clear'
        ]
      },
      {
        id: 'solar-panels',
        title: 'Solar Panels (800W)',
        description: 'Inspect solar panel installation',
        guidance: 'Check all panels for cracks or damage. Verify wiring is properly secured.',
        knownIssue: 'RECALL 25V042000: Solar charge controller fire risk. Verify controller has been updated.',
        checkPoints: [
          'No cracked panels',
          'Wiring secured and protected',
          'Mounts tight',
          'Charge controller recall addressed'
        ]
      },
      {
        id: 'roof-vents',
        title: 'Roof Vents & Skylights',
        description: 'Check all roof penetrations',
        guidance: 'Inspect each vent, skylight, and antenna mount. Ensure proper sealing.',
        checkPoints: [
          'Fan vents operate correctly',
          'Skylights not cracked',
          'All penetrations sealed',
          'Antenna mount secure'
        ]
      }
    ]
  },
  {
    id: 'undercarriage',
    name: 'Undercarriage & Suspension',
    shortName: 'Under',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'morryde-suspension',
        title: 'MORryde Independent Suspension',
        description: 'Inspect upgraded suspension system',
        guidance: 'Check all suspension components. MORryde IS4500 with 24,000 lb capacity.',
        checkPoints: [
          'Shocks show no leaks',
          'Bushings intact',
          'No loose bolts',
          'Proper ride height'
        ]
      },
      {
        id: 'tires-wheels',
        title: 'Tires & Wheels',
        description: 'Check all tires and wheels',
        guidance: 'Check tire condition, pressure, date codes, and lug nut torque.',
        checkPoints: [
          'Tread depth adequate',
          'No sidewall damage',
          'Date codes less than 5 years old',
          'Proper inflation pressure',
          'Lug nuts torqued'
        ]
      },
      {
        id: 'holding-tanks',
        title: 'Holding Tanks',
        description: 'Inspect tank mounts and valves',
        guidance: 'Check all tank brackets, dump valves, and plumbing connections.',
        checkPoints: [
          'Tank brackets secure',
          'Dump valves operate correctly',
          'No visible leaks',
          'Tank heating pads connected'
        ]
      },
      {
        id: 'leveling-system',
        title: 'Leveling System',
        description: 'Test auto-leveling operation',
        guidance: 'Run full auto-level cycle. Check all jacks extend and retract properly.',
        checkPoints: [
          'Auto-level completes successfully',
          'All jacks extend fully',
          'Jacks retract fully',
          'No error codes on panel'
        ]
      },
      {
        id: 'underbelly',
        title: 'Underbelly Enclosure',
        description: 'Check underbelly for damage',
        guidance: 'Look for tears, hanging sections, or rodent entry points.',
        checkPoints: [
          'No tears or holes',
          'Properly attached at edges',
          'Access panels secure',
          'No evidence of pests'
        ]
      }
    ]
  },
  {
    id: 'master-bedroom',
    name: 'Master Bedroom',
    shortName: 'Master',
    color: 'var(--zone-bedroom)',
    items: [
      {
        id: 'queen-bed',
        title: 'Queen Bed',
        description: 'Check bed and storage',
        guidance: 'Your unit has queen size (not king). Test lift mechanism for under-bed storage.',
        checkPoints: [
          'Mattress in good condition',
          'Lift mechanism works smoothly',
          'Under-bed storage accessible',
          'Bed frame solid'
        ]
      },
      {
        id: 'bedroom-slide-interior',
        title: 'Bedroom Slide Interior',
        description: 'Check slide interior finish',
        guidance: 'Look at cabinetry, drawers, and trim inside the bedroom slide.',
        checkPoints: [
          'All drawers slide smoothly',
          'Cabinet doors aligned',
          'No trim separation',
          'USB/outlets working'
        ]
      },
      {
        id: 'walk-in-closet',
        title: 'Walk-in Closet',
        description: 'Inspect closet and storage',
        guidance: 'Check shelving, rod, and light operation.',
        checkPoints: [
          'Shelving secure',
          'Closet rod sturdy',
          'Light operates',
          'Door closes properly'
        ]
      },
      {
        id: 'bedroom-tv',
        title: 'Bedroom TV & Entertainment',
        description: 'Test bedroom TV and connections',
        guidance: 'Power on TV. Check all inputs and cable connections.',
        checkPoints: [
          'TV powers on',
          'HDMI inputs work',
          'Antenna connection good',
          'Sound system works'
        ]
      }
    ]
  },
  {
    id: 'main-bathroom',
    name: 'Main Bathroom',
    shortName: 'Bath 1',
    color: 'var(--zone-bathroom)',
    items: [
      {
        id: 'shower-main',
        title: 'Shower (42"x30")',
        description: 'Test shower operation',
        guidance: 'Run hot and cold water. Check for leaks, proper drainage.',
        knownIssue: 'Known issue: Hot water may be slow. Requires 50 PSI minimum water pressure.',
        checkPoints: [
          'Hot water arrives within 30 seconds',
          'No leaks at connections',
          'Proper drainage',
          'Shower door/curtain works',
          'Ventilation fan operates'
        ]
      },
      {
        id: 'toilet-main',
        title: 'Porcelain Toilet',
        description: 'Test toilet operation',
        guidance: 'Flush multiple times. Check for leaks at base and water supply.',
        checkPoints: [
          'Flushes completely',
          'No leaks at base',
          'Water supply connection secure',
          'Seat attached firmly'
        ]
      },
      {
        id: 'vanity-main',
        title: 'Vanity & Sink',
        description: 'Test sink and check storage',
        guidance: 'Run faucet hot/cold. Check under-sink for leaks.',
        knownIssue: 'Check for faucet crossover - cold water mixing into hot side.',
        checkPoints: [
          'Hot and cold work correctly',
          'No crossover between hot/cold',
          'No leaks under sink',
          'Cabinet doors aligned'
        ]
      },
      {
        id: 'linen-closet',
        title: 'Pull-out Linen Closet',
        description: 'Test pull-out linen storage',
        guidance: 'Pull out fully and push back in. Check slides and stops.',
        checkPoints: [
          'Pulls out smoothly',
          'Shelves secure',
          'Pushes back and latches',
          'No binding'
        ]
      }
    ]
  },
  {
    id: 'living-kitchen',
    name: 'Living & Kitchen',
    shortName: 'Living',
    color: 'var(--zone-living)',
    items: [
      {
        id: 'l-sofa',
        title: 'L-Sofa with Recliners',
        description: 'Test all 4 recliners',
        guidance: 'Operate each recliner. Check USB charging ports.',
        checkPoints: [
          'All 4 recliners extend/retract',
          'No squeaks or binding',
          'USB ports charge',
          'Fabric undamaged'
        ]
      },
      {
        id: 'dinesk',
        title: 'Dinesk Table',
        description: 'Check table and seating',
        guidance: 'Test table adjustment if applicable. Check for stability.',
        checkPoints: [
          'Table stable',
          'Surface undamaged',
          'Seating comfortable',
          'Storage accessible'
        ]
      },
      {
        id: 'tv-65',
        title: '65" Living Room TV',
        description: 'Test main TV and fireplace',
        guidance: 'Power on TV and test fireplace operation. Check all inputs.',
        checkPoints: [
          'TV powers on',
          'All inputs work',
          'Fireplace heats',
          'Fireplace flame effect works',
          'Remote controls all functions'
        ]
      },
      {
        id: 'peninsula-island',
        title: 'Peninsula Kitchen Island',
        description: 'Inspect island and countertops',
        guidance: 'Check countertop seams, cabinet operation, and outlets.',
        checkPoints: [
          'Countertops solid, no separation',
          'Cabinet doors aligned',
          'Drawers slide smoothly',
          'Outlets working'
        ]
      },
      {
        id: 'refrigerator',
        title: 'Residential Refrigerator',
        description: 'Test refrigerator operation',
        guidance: 'Check cooling in fridge and freezer. Test ice maker if equipped.',
        checkPoints: [
          'Cooling properly',
          'Freezer at temperature',
          'Ice maker functional',
          'Doors seal properly',
          'Lights work'
        ]
      },
      {
        id: 'range-oven',
        title: 'Range & Oven',
        description: 'Test all burners and oven',
        guidance: 'Light each burner. Test oven heating.',
        checkPoints: [
          'All burners ignite',
          'Oven heats to temp',
          'Range hood fan works',
          'Range hood light works'
        ]
      },
      {
        id: 'microwave',
        title: 'Microwave',
        description: 'Test microwave operation',
        guidance: 'Run microwave with water cup. Check all functions.',
        checkPoints: [
          'Heats properly',
          'Turntable rotates',
          'Light works',
          'Door seals properly'
        ]
      },
      {
        id: 'sink-kitchen',
        title: 'Kitchen Sink',
        description: 'Test sink and faucet',
        guidance: 'Run hot and cold. Check spray hose. Look under for leaks.',
        knownIssue: 'Known issue: Kitchen sink may have slow hot water. Check water heater flow.',
        checkPoints: [
          'Hot water arrives timely',
          'Spray hose works',
          'No leaks under sink',
          'Disposal works if equipped'
        ]
      }
    ]
  },
  {
    id: 'garage',
    name: 'Garage / Flex Space',
    shortName: 'Garage',
    color: 'var(--zone-garage)',
    items: [
      {
        id: 'double-queens',
        title: 'Double Queen Beds',
        description: 'Check both queen beds',
        guidance: 'Your unit has double queens instead of HappiJac. Test both bed frames and mattresses.',
        checkPoints: [
          'Both bed frames solid',
          'Mattresses in good condition',
          'Any fold mechanisms work',
          'Lighting works for each bed'
        ]
      },
      {
        id: 'garage-bathroom',
        title: 'Garage Full Bathroom',
        description: 'Test second full bathroom',
        guidance: 'This is the rear full bathroom. Test all fixtures.',
        checkPoints: [
          'Shower has hot water',
          'Toilet flushes properly',
          'Sink operates correctly',
          'Exhaust fan works'
        ]
      },
      {
        id: 'dovetail-storage',
        title: 'Dovetail Storage',
        description: 'Check lockable dovetail storage',
        guidance: 'Access storage compartment. Check locking mechanism.',
        checkPoints: [
          'Lock operates smoothly',
          'Door opens fully',
          'Interior undamaged',
          'Latches securely'
        ]
      },
      {
        id: 'garage-climate',
        title: 'Garage Climate',
        description: 'Test garage heating/cooling',
        guidance: 'Verify garage AC and heating reach this space properly.',
        checkPoints: [
          'AC cools garage area',
          'Heat reaches garage area',
          'Vents open/close',
          'No unusual drafts'
        ]
      },
      {
        id: 'garage-outlets',
        title: 'Garage Outlets & Lighting',
        description: 'Test all garage electrical',
        guidance: 'Test each outlet. Check all lights.',
        checkPoints: [
          'All outlets have power',
          '12V outlets work',
          'USB charging ports work',
          'All lights operate'
        ]
      }
    ]
  },
  {
    id: 'electrical',
    name: 'Electrical Systems',
    shortName: 'Elec',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'victron-system',
        title: 'Victron Energy System',
        description: 'Check Victron inverter/charger',
        guidance: 'Access Victron system panel. Check for error codes and proper charging.',
        checkPoints: [
          'No error codes displayed',
          'Charging from shore power',
          'Battery levels showing',
          'Inverter mode works'
        ]
      },
      {
        id: 'battery-bank',
        title: 'Lithium Battery Bank',
        description: 'Inspect battery installation',
        guidance: 'Check battery connections and BMS indicator lights.',
        checkPoints: [
          'Connections tight',
          'BMS showing normal',
          'No swelling or damage',
          'Proper ventilation'
        ]
      },
      {
        id: 'solar-controller',
        title: 'Solar Charge Controller',
        description: 'Verify solar charging',
        guidance: 'Check controller shows solar input. Verify recall addressed.',
        knownIssue: 'RECALL 25V042000: Fire risk. Verify controller software/hardware updated.',
        checkPoints: [
          'Shows solar input in sun',
          'Recall addressed/documented',
          'No error codes',
          'Proper charge state'
        ]
      },
      {
        id: 'shore-power',
        title: 'Shore Power Connection',
        description: 'Test 50-amp connection',
        guidance: 'Verify proper 50-amp connection. Check for loose connections.',
        checkPoints: [
          'Cord connects properly',
          'No heat at connection',
          'Transfer switch works',
          'All circuits powered'
        ]
      },
      {
        id: 'generator',
        title: 'Generator',
        description: 'Test generator start and operation',
        guidance: 'Start generator. Let run and test under load.',
        checkPoints: [
          'Starts easily',
          'Runs smoothly',
          'Powers AC units',
          'Auto-transfer works',
          'Exhaust exits properly'
        ]
      },
      {
        id: 'gfci-outlets',
        title: 'GFCI Outlets',
        description: 'Test all GFCI protected outlets',
        guidance: 'Test/reset each GFCI outlet. Verify protection working.',
        knownIssue: 'Known issue: Bathroom GFCI may trip. Check for wiring issues.',
        checkPoints: [
          'All GFCIs test/reset',
          'Downstream outlets protected',
          'No random tripping',
          'Kitchen GFCI works'
        ]
      }
    ]
  },
  {
    id: 'plumbing',
    name: 'Plumbing Systems',
    shortName: 'Plumb',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'water-heater',
        title: 'Tankless Water Heater',
        description: 'Test water heater operation',
        guidance: 'RVMP tankless unit. Test with multiple fixtures running.',
        knownIssue: 'Known issue: RVMP coil leaks reported. Check for any water around unit.',
        checkPoints: [
          'Heats water properly',
          'No error codes',
          'No leaks around unit',
          'Flow rate adequate',
          'Works on electric and propane'
        ]
      },
      {
        id: 'water-pump',
        title: 'Fresh Water Pump',
        description: 'Test 12V water pump',
        guidance: 'Test pump operation. Should build pressure and stop.',
        checkPoints: [
          'Builds pressure',
          'Stops when pressure reached',
          'No unusual cycling',
          'Flow rate good'
        ]
      },
      {
        id: 'city-water',
        title: 'City Water Connection',
        description: 'Test city water inlet',
        guidance: 'Connect city water. Check for leaks and pressure.',
        checkPoints: [
          'Connects properly',
          'No leaks at connection',
          'Regulator works',
          'Check valve functional'
        ]
      },
      {
        id: 'low-point-drains',
        title: 'Low Point Drains',
        description: 'Check winterization drains',
        guidance: 'Locate and test low point drain valves.',
        checkPoints: [
          'Both valves accessible',
          'Open and close properly',
          'No leaks when closed'
        ]
      },
      {
        id: 'dump-valves',
        title: 'Tank Dump Valves',
        description: 'Test black and gray dump valves',
        guidance: 'Operate each valve. Check for smooth operation.',
        checkPoints: [
          'Black valve operates',
          'Gray valve operates',
          'No leaks when closed',
          'Handles move freely'
        ]
      }
    ]
  },
  {
    id: 'hvac',
    name: 'HVAC Systems',
    shortName: 'HVAC',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'ac-units-test',
        title: 'AC Units Test (3x)',
        description: 'Test all three AC units',
        guidance: 'Run each AC unit on high cool. Verify cold air output.',
        knownIssue: 'Known issue: Heat pump may run compressor but not blower. Check all modes.',
        checkPoints: [
          'Front bedroom AC cools',
          'Living area AC cools',
          'Garage AC cools',
          'All thermostats respond',
          'Fan speeds work'
        ]
      },
      {
        id: 'heat-pumps',
        title: 'Heat Pump Mode',
        description: 'Test heat pump heating',
        guidance: 'Switch to heat mode. Verify warm air output.',
        checkPoints: [
          'Heat mode engages',
          'Warm air produced',
          'No error codes',
          'Blower runs with compressor'
        ]
      },
      {
        id: 'propane-furnace',
        title: 'Propane Furnace',
        description: 'Test LP furnace operation',
        guidance: 'Run furnace on propane. Check all ducted vents.',
        checkPoints: [
          'Ignites properly',
          'Heats to temperature',
          'Blower cycles correctly',
          'Heat at all vents'
        ]
      },
      {
        id: 'vent-fans',
        title: 'Vent Fans',
        description: 'Test all vent fans',
        guidance: 'Run each vent fan. Check speeds and rain sensor if equipped.',
        checkPoints: [
          'All fans run',
          'Multiple speeds work',
          'Rain sensor closes vent',
          'No unusual noises'
        ]
      }
    ]
  },
  {
    id: 'propane',
    name: 'Propane System',
    shortName: 'LP',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'propane-tanks',
        title: 'Propane Tanks',
        description: 'Inspect LP tank installation',
        guidance: 'Check tank mounting, valves, and regulator.',
        checkPoints: [
          'Tanks secured properly',
          'Valves operate smoothly',
          'Regulator not damaged',
          'Cover fits properly'
        ]
      },
      {
        id: 'propane-leak-test',
        title: 'LP Leak Test',
        description: 'Check for propane leaks',
        guidance: 'With system pressurized, check all connections with soapy water or detector.',
        checkPoints: [
          'No leaks at regulator',
          'No leaks at tank connections',
          'LP detector not alarming',
          'All connections tight'
        ]
      },
      {
        id: 'lp-detector',
        title: 'LP/CO Detector',
        description: 'Test safety detectors',
        guidance: 'Test LP and CO detectors using test button.',
        checkPoints: [
          'LP detector tests OK',
          'CO detector tests OK',
          'Alarms audible',
          'Date within service life'
        ]
      }
    ]
  },
  {
    id: 'final-checks',
    name: 'Final Walkthrough',
    shortName: 'Final',
    color: 'var(--zone-systems)',
    items: [
      {
        id: 'documentation',
        title: 'Documentation Check',
        description: 'Verify all documents received',
        guidance: 'Confirm you have all manuals, warranties, and recall documentation.',
        checkPoints: [
          'Owners manual received',
          'Warranty documentation',
          'Appliance manuals',
          'Recall completion certificates'
        ]
      },
      {
        id: 'keys-remotes',
        title: 'Keys & Remotes',
        description: 'Verify all keys and remotes',
        guidance: 'Test each key and remote. Confirm quantities.',
        checkPoints: [
          'Entry door keys (2)',
          'Storage compartment keys',
          'Awning remotes',
          'TV remotes',
          'All spares accounted for'
        ]
      },
      {
        id: 'overall-finish',
        title: 'Overall Finish Quality',
        description: 'Final quality inspection',
        guidance: 'Walk through entire unit one more time. Note any cosmetic issues.',
        checkPoints: [
          'No scratches or dents',
          'All trim attached',
          'No loose screws visible',
          'Clean and ready'
        ]
      }
    ]
  }
];

export function getTotalItems(): number {
  return ZONES.reduce((total, zone) => total + zone.items.length, 0);
}

export function getZoneById(id: string): InspectionZone | undefined {
  return ZONES.find(zone => zone.id === id);
}

export function getItemById(itemId: string): { zone: InspectionZone; item: InspectionItem } | undefined {
  for (const zone of ZONES) {
    const item = zone.items.find(i => i.id === itemId);
    if (item) {
      return { zone, item };
    }
  }
  return undefined;
}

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
