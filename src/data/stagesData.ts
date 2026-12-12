export interface StageItem {
  id: string;
  name: string;
  code?: string;
  icon?: string;
  description?: string;
  children?: StageItem[];
}

export interface StageHierarchySelection {
  superStage: string;
  stage: string;
  subStage: string;
  subSubStage: string;
  fullPath: string;
}

export const STAGES_HIERARCHY: StageItem[] = [
  {
    id: 'super-1',
    name: 'Substructure & Foundation',
    code: 'SS-01',
    icon: 'foundation',
    description: 'Earthwork, excavation, footing, PCC, plinth beams and damp proofing',
    children: [
      {
        id: 'stg-1-1',
        name: 'Excavation & Earthwork',
        code: 'EXC',
        icon: 'landslide',
        children: [
          {
            id: 'sub-1-1-1',
            name: 'Deep Trench Excavation',
            code: 'TRN',
            children: [
              { id: 'sss-1-1-1-1', name: 'Slope Angle & Shoring Inspection', code: 'SSS-101' },
              { id: 'sss-1-1-1-2', name: 'Soil Bearing Capacity (SBC) Verification', code: 'SSS-102' },
              { id: 'sss-1-1-1-3', name: 'Dewatering & Sump Pump System', code: 'SSS-103' },
              { id: 'sss-1-1-1-4', name: 'Invert Levels & Laser Benchmarking', code: 'SSS-104' },
            ],
          },
          {
            id: 'sub-1-1-2',
            name: 'Anti-Termite Treatment (ATT)',
            code: 'ATT',
            children: [
              { id: 'sss-1-1-2-1', name: 'Chemical Concentration Ratio Check', code: 'SSS-105' },
              { id: 'sss-1-1-2-2', name: 'Perimeter Spraying & Barrier Uniformity', code: 'SSS-106' },
              { id: 'sss-1-1-2-3', name: 'Pre-PCC Ground Permeation Sign-off', code: 'SSS-107' },
            ],
          },
        ],
      },
      {
        id: 'stg-1-2',
        name: 'Plain Cement Concrete (PCC)',
        code: 'PCC',
        icon: 'layers',
        children: [
          {
            id: 'sub-1-2-1',
            name: 'Subgrade & Polythene Barrier',
            code: 'SGB',
            children: [
              { id: 'sss-1-2-1-1', name: 'Core Cutter Dry Density Compaction Test', code: 'SSS-110' },
              { id: 'sss-1-2-1-2', name: '250 Micron Polythene Sheet Overlap', code: 'SSS-111' },
              { id: 'sss-1-2-1-3', name: 'PCC Edge Shuttering Line & Level', code: 'SSS-112' },
            ],
          },
          {
            id: 'sub-1-2-2',
            name: 'PCC Casting & Curing',
            code: 'PCC-C',
            children: [
              { id: 'sss-1-2-2-1', name: 'PCC Mix Slump & Grade Verification', code: 'SSS-113' },
              { id: 'sss-1-2-2-2', name: 'Top Surface Screed & Finish Level', code: 'SSS-114' },
              { id: 'sss-1-2-2-3', name: '7-Day Ponding Curing Log Sheet', code: 'SSS-115' },
            ],
          },
        ],
      },
      {
        id: 'stg-1-3',
        name: 'Footing & Raft Foundation',
        code: 'FTG',
        icon: 'domain',
        children: [
          {
            id: 'sub-1-3-1',
            name: 'Footing Rebar Reinforcement',
            code: 'RBR',
            children: [
              { id: 'sss-1-3-1-1', name: 'Rebar Diameter & Fe500D Grade Check', code: 'SSS-120' },
              { id: 'sss-1-3-1-2', name: 'Bar Spacing & Binding Wire Tie Pitch', code: 'SSS-121' },
              { id: 'sss-1-3-1-3', name: '50mm Concrete Cover Block Placement', code: 'SSS-122' },
              { id: 'sss-1-3-1-4', name: 'Column Starter Dowel Centerline & Plumb', code: 'SSS-123' },
            ],
          },
          {
            id: 'sub-1-3-2',
            name: 'Footing Shuttering & Casting',
            code: 'SHT',
            children: [
              { id: 'sss-1-3-2-1', name: 'Steel Plate Line, Diagonal & Tie Rods', code: 'SSS-124' },
              { id: 'sss-1-3-2-2', name: 'High-Frequency Needle Vibration Audit', code: 'SSS-125' },
              { id: 'sss-1-3-2-3', name: 'Cube Sample Casting (6 Cubes / 50m³)', code: 'SSS-126' },
            ],
          },
        ],
      },
      {
        id: 'stg-1-4',
        name: 'Plinth Beam & Damp Proofing',
        code: 'PLB',
        icon: 'line_weight',
        children: [
          {
            id: 'sub-1-4-1',
            name: 'Plinth Beam Reinforcement',
            code: 'PLB-R',
            children: [
              { id: 'sss-1-4-1-1', name: 'Stirrup 135° Hook Angle & End Spacing', code: 'SSS-130' },
              { id: 'sss-1-4-1-2', name: 'Top & Bottom Lapping Length Staggering', code: 'SSS-131' },
              { id: 'sss-1-4-1-3', name: 'Beam Bottom & Side Clear Cover (25mm)', code: 'SSS-132' },
            ],
          },
          {
            id: 'sub-1-4-2',
            name: 'Damp Proof Course (DPC 50mm)',
            code: 'DPC',
            children: [
              { id: 'sss-1-4-2-1', name: 'Integral Waterproofing Admixture Dose', code: 'SSS-133' },
              { id: 'sss-1-4-2-2', name: 'Hot Bitumen / Primer Coat Application', code: 'SSS-134' },
              { id: 'sss-1-4-2-3', name: 'Top Surface Benchmarking for Masonry', code: 'SSS-135' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'super-2',
    name: 'Superstructure RCC',
    code: 'SS-02',
    icon: 'apartment',
    description: 'RCC columns, formwork, slab reinforcement, casting, and de-shuttering',
    children: [
      {
        id: 'stg-2-1',
        name: 'RCC Columns',
        code: 'COL',
        icon: 'view_column',
        children: [
          {
            id: 'sub-2-1-1',
            name: 'Column Rebar Reinforcement',
            code: 'COL-R',
            children: [
              { id: 'sss-2-1-1-1', name: 'Main Vertical Bar Lapping & Staggering', code: 'SSS-201' },
              { id: 'sss-2-1-1-2', name: 'Lateral Tie / Stirrup Confinement Zone', code: 'SSS-202' },
              { id: 'sss-2-1-1-3', name: '40mm High-Density Cover Block Spacers', code: 'SSS-203' },
              { id: 'sss-2-1-1-4', name: 'Centerline Offset & Alignment Survey', code: 'SSS-204' },
            ],
          },
          {
            id: 'sub-2-1-2',
            name: 'Column Formwork & Pouring',
            code: 'COL-F',
            children: [
              { id: 'sss-2-1-2-1', name: 'Shuttering Two-Axis Plumb Bob Verification', code: 'SSS-205' },
              { id: 'sss-2-1-2-2', name: 'Kicker Joint Cleaning & Grout Seal', code: 'SSS-206' },
              { id: 'sss-2-1-2-3', name: 'Free Fall Height (<1.5m) Pouring Control', code: 'SSS-207' },
              { id: 'sss-2-1-2-4', name: '24-Hour De-shuttering & Column Wrapping', code: 'SSS-208' },
            ],
          },
        ],
      },
      {
        id: 'stg-2-2',
        name: 'Slab & Beam Formwork',
        code: 'SHT-SLB',
        icon: 'table_restaurant',
        children: [
          {
            id: 'sub-2-2-1',
            name: 'Staging, Props & Scaffolding',
            code: 'STG',
            children: [
              { id: 'sss-2-2-1-1', name: 'Cuplock / Prop Verticality & Bracing', code: 'SSS-210' },
              { id: 'sss-2-2-1-2', name: 'Sole Plate Footing & Jack Extension Check', code: 'SSS-211' },
              { id: 'sss-2-2-1-3', name: 'Camber Allowance (3mm per meter span)', code: 'SSS-212' },
            ],
          },
          {
            id: 'sub-2-2-2',
            name: 'Beam Bottom & Plywood Decking',
            code: 'DCK',
            children: [
              { id: 'sss-2-2-2-1', name: 'Plywood Sheet Joint Foam Tape Sealing', code: 'SSS-213' },
              { id: 'sss-2-2-2-2', name: 'Water-Level Tube / Auto-Level Benchmark', code: 'SSS-214' },
              { id: 'sss-2-2-2-3', name: 'Shuttering Release Agent Uniform Coating', code: 'SSS-215' },
            ],
          },
        ],
      },
      {
        id: 'stg-2-3',
        name: 'Slab & Beam Reinforcement',
        code: 'SLB-R',
        icon: 'grid_on',
        children: [
          {
            id: 'sub-2-3-1',
            name: 'Beam Caging & Lapping',
            code: 'BM-R',
            children: [
              { id: 'sss-2-3-1-1', name: 'Top Tension & Bottom Compression Bars', code: 'SSS-220' },
              { id: 'sss-2-3-1-2', name: 'Shear Links Pitch Near Column Node', code: 'SSS-221' },
              { id: 'sss-2-3-1-3', name: 'Beam-Column Junction Ductility Ties', code: 'SSS-222' },
            ],
          },
          {
            id: 'sub-2-3-2',
            name: 'Slab Mesh & Clear Cover',
            code: 'SLB-M',
            children: [
              { id: 'sss-2-3-2-1', name: 'Bottom Main & Distribution Bar Spacing', code: 'SSS-223' },
              { id: 'sss-2-3-2-2', name: 'Top Crank / Negative Bar Support Chairs', code: 'SSS-224' },
              { id: 'sss-2-3-2-3', name: '20mm PVC Cover Spacers Density (4/m²)', code: 'SSS-225' },
              { id: 'sss-2-3-2-4', name: 'Electrical Fan Box & Conduit Cutout Fix', code: 'SSS-226' },
            ],
          },
        ],
      },
      {
        id: 'stg-2-4',
        name: 'Slab Concrete Casting & Curing',
        code: 'SLB-C',
        icon: 'water_drop',
        children: [
          {
            id: 'sub-2-4-1',
            name: 'Pre-Pour Card Clearance',
            code: 'PPR',
            children: [
              { id: 'sss-2-4-1-1', name: 'Air Compressor Air-Blow Debris Clearing', code: 'SSS-230' },
              { id: 'sss-2-4-1-2', name: 'MEP Conduit Sleeve Crossing Sign-off', code: 'SSS-231' },
              { id: 'sss-2-4-1-3', name: 'Structural Consultant Pour Card Authorization', code: 'SSS-232' },
            ],
          },
          {
            id: 'sub-2-4-2',
            name: 'Pouring, Vibration & Screeding',
            code: 'CST',
            children: [
              { id: 'sss-2-4-2-1', name: 'RMC Transit Slump & Temp (°C) Check', code: 'SSS-233' },
              { id: 'sss-2-4-2-2', name: 'Cube Sample Casting for 7-day & 28-day Test', code: 'SSS-234' },
              { id: 'sss-2-4-2-3', name: 'Power Trowel Level Float Finishing', code: 'SSS-235' },
              { id: 'sss-2-4-2-4', name: 'Bund Making & 14-Day Water Ponding Curing', code: 'SSS-236' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'super-3',
    name: 'Masonry & Wet Finishes',
    code: 'SS-03',
    icon: 'dashboard',
    description: 'Blockwork, mortar joints, lintels, internal/external plaster, and waterproofing',
    children: [
      {
        id: 'stg-3-1',
        name: 'Blockwork & Masonry',
        code: 'BLK',
        icon: 'square',
        children: [
          {
            id: 'sub-3-1-1',
            name: 'AAC / Red Brick Laying',
            code: 'BLK-L',
            children: [
              { id: 'sss-3-1-1-1', name: 'Mortar Bed Joint Uniformity (3-4mm)', code: 'SSS-301' },
              { id: 'sss-3-1-1-2', name: 'Vertical Plumb Rule & Horizontal Line', code: 'SSS-302' },
              { id: 'sss-3-1-1-3', name: 'Galvanized Tie Straps at RCC Column Edge', code: 'SSS-303' },
              { id: 'sss-3-1-1-4', name: 'Sill Band & Continuous Lintel Casting', code: 'SSS-304' },
            ],
          },
        ],
      },
      {
        id: 'stg-3-2',
        name: 'Plastering & Gypsum Finish',
        code: 'PLS',
        icon: 'format_paint',
        children: [
          {
            id: 'sub-3-2-1',
            name: 'Substrate Prep & Bull Marking',
            code: 'PLS-P',
            children: [
              { id: 'sss-3-2-1-1', name: 'RCC Beam/Column Surface Hacking (40/sq.ft)', code: 'SSS-310' },
              { id: 'sss-3-2-1-2', name: 'GI Wire Mesh at RCC-to-Masonry Junctions', code: 'SSS-311' },
              { id: 'sss-3-2-1-3', name: 'Bull Mark Level Dots Alignment (2m grid)', code: 'SSS-312' },
            ],
          },
          {
            id: 'sub-3-2-2',
            name: 'Plaster Application & Right-Angle',
            code: 'PLS-A',
            children: [
              { id: 'sss-3-2-2-1', name: 'Undercoat Thickness & Groove Scoring', code: 'SSS-313' },
              { id: 'sss-3-2-2-2', name: 'Room Corner Right-Angle (90° Square) Check', code: 'SSS-314' },
              { id: 'sss-3-2-2-3', name: '10-Day Curing Verification & Crack Audit', code: 'SSS-315' },
            ],
          },
        ],
      },
      {
        id: 'stg-3-3',
        name: 'Waterproofing Systems',
        code: 'WPR',
        icon: 'water_drop',
        children: [
          {
            id: 'sub-3-3-1',
            name: 'Wet Areas & Balconies',
            code: 'WPR-W',
            children: [
              { id: 'sss-3-3-1-1', name: 'Coba / Fillet Chamfer at 90° Wall Corners', code: 'SSS-320' },
              { id: 'sss-3-3-1-2', name: '2-Coat Elastomeric Polymer Slurry Film', code: 'SSS-321' },
              { id: 'sss-3-3-1-3', name: 'Drain Core Collar Sealing & UPVC Fitment', code: 'SSS-322' },
              { id: 'sss-3-3-1-4', name: '48-Hour Ponding Water Test (Zero Ingress)', code: 'SSS-323' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'super-4',
    name: 'MEP Services & Utilities',
    code: 'SS-04',
    icon: 'bolt',
    description: 'Electrical conduits, plumbing pressure tests, HVAC ducts, and drainage',
    children: [
      {
        id: 'stg-4-1',
        name: 'Electrical & Low Voltage (LV)',
        code: 'ELE',
        icon: 'electric_bolt',
        children: [
          {
            id: 'sub-4-1-1',
            name: 'Wall Chasing & Conduit Pipes',
            code: 'ELE-C',
            children: [
              { id: 'sss-4-1-1-1', name: 'Concealed Wall Chase Depth & Alignment', code: 'SSS-401' },
              { id: 'sss-4-1-1-2', name: 'Modular Metal Switch Box Plumb & Level', code: 'SSS-402' },
              { id: 'sss-4-1-1-3', name: 'Heavy Duty PVC Conduit Solvent Jointing', code: 'SSS-403' },
            ],
          },
          {
            id: 'sub-4-1-2',
            name: 'Wiring, DB & Insulation Test',
            code: 'ELE-W',
            children: [
              { id: 'sss-4-1-2-1', name: 'FRLS Copper Wire Color Code (R-Y-B-N-E)', code: 'SSS-404' },
              { id: 'sss-4-1-2-2', name: 'Distribution Board (DB) Dressing & MCB', code: 'SSS-405' },
              { id: 'sss-4-1-2-3', name: 'Megger 500V Insulation Resistance Test', code: 'SSS-406' },
              { id: 'sss-4-1-2-4', name: 'Earth Pit Resistance Measurement (<1.0 Ω)', code: 'SSS-407' },
            ],
          },
        ],
      },
      {
        id: 'stg-4-2',
        name: 'Plumbing & Drainage',
        code: 'PLM',
        icon: 'faucet',
        children: [
          {
            id: 'sub-4-2-1',
            name: 'Water Supply Piping',
            code: 'PLM-S',
            children: [
              { id: 'sss-4-2-1-1', name: 'CPVC Concealed Piping Route & Clamps', code: 'SSS-410' },
              { id: 'sss-4-2-1-2', name: 'Hydrostatic Pressure Test (10 bar 24 hrs)', code: 'SSS-411' },
              { id: 'sss-4-2-1-3', name: 'Mixer & Spout Center Distance (150mm)', code: 'SSS-412' },
            ],
          },
          {
            id: 'sub-4-2-2',
            name: 'Soil & Waste Lines',
            code: 'PLM-D',
            children: [
              { id: 'sss-4-2-2-1', name: 'SWR Pipe Gradient / Slope Ratio (1:50)', code: 'SSS-413' },
              { id: 'sss-4-2-2-2', name: 'Cleanout Plug & Nahani Trap Water Seal', code: 'SSS-414' },
              { id: 'sss-4-2-2-3', name: 'Vertical Stack Vent & Clamping Spacing', code: 'SSS-415' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'super-5',
    name: 'Architectural Finishes & Handover',
    code: 'SS-05',
    icon: 'check_circle',
    description: 'Tiling, painting, doors, windows, and final pre-handover snag audits',
    children: [
      {
        id: 'stg-5-1',
        name: 'Tiling & Flooring',
        code: 'TIL',
        icon: 'grid_view',
        children: [
          {
            id: 'sub-5-1-1',
            name: 'Vitrified / Ceramic Tile Laying',
            code: 'TIL-L',
            children: [
              { id: 'sss-5-1-1-1', name: 'Floor Screed Slope towards Floor Trap', code: 'SSS-501' },
              { id: 'sss-5-1-1-2', name: 'Lipping & Surface Flushness (<0.5mm)', code: 'SSS-502' },
              { id: 'sss-5-1-1-3', name: 'Hollow Sound Tapping Detection Survey', code: 'SSS-503' },
              { id: 'sss-5-1-1-4', name: 'Epoxy Joint Grouting & Skirting Alignment', code: 'SSS-504' },
            ],
          },
        ],
      },
      {
        id: 'stg-5-2',
        name: 'Painting & Joinery',
        code: 'PNT',
        icon: 'brush',
        children: [
          {
            id: 'sub-5-2-1',
            name: 'Internal Wall Painting',
            code: 'PNT-I',
            children: [
              { id: 'sss-5-2-1-1', name: 'Moisture Content Verification (<12%)', code: 'SSS-510' },
              { id: 'sss-5-2-1-2', name: '2-Coat Putty Sanding & Primer Coverage', code: 'SSS-511' },
              { id: 'sss-5-2-1-3', name: 'Final Coat Uniformity & Roller Marks Check', code: 'SSS-512' },
            ],
          },
          {
            id: 'sub-5-2-2',
            name: 'Doors, Windows & Hardware',
            code: 'DRS',
            children: [
              { id: 'sss-5-2-2-1', name: 'UPVC Window Outer Frame Plumb & Diagonal', code: 'SSS-513' },
              { id: 'sss-5-2-2-2', name: 'Perimeter Weather Silicone Water Seal', code: 'SSS-514' },
              { id: 'sss-5-2-2-3', name: 'Flush Door Clearances & Lock Latch Action', code: 'SSS-515' },
            ],
          },
        ],
      },
      {
        id: 'stg-5-3',
        name: 'Pre-Handover Snagging',
        code: 'PDI',
        icon: 'fact_check',
        children: [
          {
            id: 'sub-5-3-1',
            name: 'Final Inspection & De-snagging',
            code: 'PDI-F',
            children: [
              { id: 'sss-5-3-1-1', name: 'Architectural Snag Punch List Clearance', code: 'SSS-520' },
              { id: 'sss-5-3-1-2', name: 'Electrical & Plumbing Live Load Test', code: 'SSS-521' },
              { id: 'sss-5-3-1-3', name: 'Deep Cleaning & Glass Scratch Inspection', code: 'SSS-522' },
              { id: 'sss-5-3-1-4', name: 'De-snagged Handover Certificate Sign-off', code: 'SSS-523' },
            ],
          },
        ],
      },
    ],
  },
];
