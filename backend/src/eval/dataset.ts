export interface EvalCase {
  id: string;
  message: string;
  expectedCategory:
    | 'product_enquiry'
    | 'price_enquiry'
    | 'availability_enquiry'
    | 'delivery_enquiry'
    | 'order_issue'
    | 'return_request'
    | 'complaint'
    | 'general_enquiry';
  expectedLanguage: 'english' | 'tamil' | 'tanglish';
  expectedPriority: 'low' | 'medium' | 'high';
}

/**
 * Small labelled evaluation set (35 fictional enquiries across English, Tamil, and Tanglish).
 * Note: This is a small internal test set for benchmarking — NOT proof of general real-world accuracy.
 */
export const EVAL_DATASET: EvalCase[] = [
  // English — 15 cases
  { id: 'E01', message: 'What sizes of Finolex PVC pipes do you carry?', expectedCategory: 'product_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E02', message: 'How much is one 20L Asian Paints Apex bucket?', expectedCategory: 'price_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E03', message: 'Is the 1000L Sintex water tank currently in stock?', expectedCategory: 'availability_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E04', message: 'Do you deliver cement bags to Srirangam and how long does it take?', expectedCategory: 'delivery_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E05', message: 'You delivered 2 inch elbows instead of 1 inch elbows in my morning order.', expectedCategory: 'order_issue', expectedLanguage: 'english', expectedPriority: 'high' },
  { id: 'E06', message: 'Can I return two unopened boxes of wall putty bought yesterday?', expectedCategory: 'return_request', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E07', message: 'The CPVC pipe bundle arrived cracked and completely damaged!', expectedCategory: 'complaint', expectedLanguage: 'english', expectedPriority: 'high' },
  { id: 'E08', message: 'What time do you open on Sundays?', expectedCategory: 'general_enquiry', expectedLanguage: 'english', expectedPriority: 'low' },
  { id: 'E09', message: 'Does the Jaquar angle cock come with a wall flange included?', expectedCategory: 'product_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E10', message: 'Please share the rate for UltraTech Cement per bag.', expectedCategory: 'price_enquiry', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E11', message: 'Do you accept UPI or credit card payments?', expectedCategory: 'general_enquiry', expectedLanguage: 'english', expectedPriority: 'low' },
  { id: 'E12', message: 'My submersible pump stopped working and gave a mild electric shock!', expectedCategory: 'complaint', expectedLanguage: 'english', expectedPriority: 'high' },
  { id: 'E13', message: 'Three LED bulbs are missing from the invoice I just received.', expectedCategory: 'order_issue', expectedLanguage: 'english', expectedPriority: 'high' },
  { id: 'E14', message: 'What is the refund policy for defective taps?', expectedCategory: 'return_request', expectedLanguage: 'english', expectedPriority: 'medium' },
  { id: 'E15', message: 'Where exactly is your shop located in Trichy?', expectedCategory: 'general_enquiry', expectedLanguage: 'english', expectedPriority: 'low' },

  // Tanglish — 12 cases
  { id: 'T01', message: '1 inch PVC pipe stock irukka? rate enna?', expectedCategory: 'availability_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T02', message: 'Asian Paints white primer 4L evlo rate sir?', expectedCategory: 'price_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T03', message: 'Inaikku evening home delivery kedaikuma Trichy town la?', expectedCategory: 'delivery_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T04', message: 'Enakku vandha water tap leak aagudhu, romba worst quality.', expectedCategory: 'complaint', expectedLanguage: 'tanglish', expectedPriority: 'high' },
  { id: 'T05', message: 'Nethu vaangina paint tin sealed ah irukku, exchange pannalama?', expectedCategory: 'return_request', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T06', message: 'Morning order la 5 cement bag dhaan vandhuchu, 2 bag missing.', expectedCategory: 'order_issue', expectedLanguage: 'tanglish', expectedPriority: 'high' },
  { id: 'T07', message: 'Kadai eppo open pannuveenga morning?', expectedCategory: 'general_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'low' },
  { id: 'T08', message: 'SS kitchen sink double bowl model available irukka?', expectedCategory: 'availability_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T09', message: 'Bosch drill machine warranty evlo varusham irukku?', expectedCategory: 'product_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T10', message: 'Delivery charge evlo aagum 10km distance ku?', expectedCategory: 'delivery_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T11', message: 'M-Seal 500g price sollunga anna.', expectedCategory: 'price_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },
  { id: 'T12', message: 'CPVC pipe hot water ku set aaguma?', expectedCategory: 'product_enquiry', expectedLanguage: 'tanglish', expectedPriority: 'medium' },

  // Tamil script — 8 cases
  { id: 'M01', message: 'பிவிசி பைப் 1 இன்ச் கையிருப்பில் உள்ளதா?', expectedCategory: 'availability_enquiry', expectedLanguage: 'tamil', expectedPriority: 'medium' },
  { id: 'M02', message: 'சிமெண்ட் மூட்டை ஒன்றின் விலை என்ன?', expectedCategory: 'price_enquiry', expectedLanguage: 'tamil', expectedPriority: 'medium' },
  { id: 'M03', message: 'நாளை காலை வீட்டிற்கு டெலிவரி செய்ய முடியுமா?', expectedCategory: 'delivery_enquiry', expectedLanguage: 'tamil', expectedPriority: 'medium' },
  { id: 'M04', message: 'நீங்கள் அனுப்பிய தண்ணீர் குழாய் உடைந்து உள்ளது, உடனே மாற்றி தாருங்கள்.', expectedCategory: 'complaint', expectedLanguage: 'tamil', expectedPriority: 'high' },
  { id: 'M05', message: 'கடை திறக்கும் நேரம் மற்றும் முகவரி சொல்லுங்கள்.', expectedCategory: 'general_enquiry', expectedLanguage: 'tamil', expectedPriority: 'low' },
  { id: 'M06', message: 'நேற்று வாங்கிய பொருளை திருப்பி கொடுக்க முடியுமா?', expectedCategory: 'return_request', expectedLanguage: 'tamil', expectedPriority: 'medium' },
  { id: 'M07', message: 'நான் ஆர்டர் செய்த நிறத்திற்கு பதிலாக வேறு பெயிண்ட் வந்துவிட்டது.', expectedCategory: 'order_issue', expectedLanguage: 'tamil', expectedPriority: 'high' },
  { id: 'M08', message: 'எல்இடி பல்ப் எத்தனை வாட்ஸ் உள்ளது?', expectedCategory: 'product_enquiry', expectedLanguage: 'tamil', expectedPriority: 'medium' },
];
