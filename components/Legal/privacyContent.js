import Link from 'next/link'

// The legal text of the Privacy page. The table of contents and numbering on the page come from this list.
export const PRIVACY_GROUPS = [
    { id: 'collection', label: 'Scope & Collection' },
    { id: 'usage', label: 'Use, ID & Sharing' },
    { id: 'security', label: 'Storage & Security' },
    { id: 'rights', label: 'Rights & DPDPA Law' },
]

const RETENTION_ROWS = [
    ['Registration details', 'Retained for festival administration and necessary post-event records.'],
    [
        'College ID copies',
        'Retained only for the period necessary for verification and related authorised requirements.',
    ],
    [
        'Aadhaar-related documents',
        'Kept to the minimum extent necessary and deleted when no longer required, subject to applicable law.',
    ],
    ['Payment records', 'Retained in accordance with applicable financial, accounting and institutional requirements.'],
    ['Accommodation records', 'Retained for relevant administrative, safety and verification requirements.'],
    [
        'Security and access logs',
        'Retained for the period required by applicable institutional policies and legal obligations.',
    ],
    [
        'Photographs and videos',
        'Retained as part of authorised festival documentation and archives, subject to applicable requirements.',
    ],
    [
        'Support and complaint records',
        'Retained for the period necessary to resolve the matter and maintain relevant administrative records.',
    ],
]

export const PRIVACY_SECTIONS = [
    {
        id: 'introduction',
        look: 'bare',
        num: '01',
        group: 'collection',
        title: 'Introduction',
        content: (
            <>
                <p>
                    Anwesha 2027, the annual cultural festival of the Indian Institute of Technology Patna (IIT Patna),
                    is committed to respecting and protecting the privacy of all individuals who register for,
                    participate in, attend or otherwise engage with the festival.
                </p>
                <p>
                    This Privacy Policy explains how personal information is collected, processed, used, stored,
                    disclosed and protected in connection with Anwesha 2027, including through its official website,
                    registration portal, event registrations, campus entry procedures and other festival-related
                    activities.
                </p>
                <p>
                    By accessing the official Anwesha 2027 platforms, submitting a registration or providing personal
                    information to the organising team, participants acknowledge that they have read this Privacy Policy
                    and understand the purposes for which their information may be processed.
                </p>
                <p>
                    The festival aims to follow the principles of transparency, purpose limitation, data minimisation,
                    security and responsible handling of personal information, in accordance with applicable laws and
                    institutional policies.
                </p>
            </>
        ),
    },
    {
        id: 'scope-of-policy',
        look: 'letter',
        art: 'bird',
        num: '02',
        group: 'collection',
        title: 'Scope of This Policy',
        content: (
            <>
                <p>This Privacy Policy applies to personal information collected in connection with:</p>
                <ul>
                    <li>Registration for Anwesha 2027 and the purchase or allocation of festival passes.</li>
                    <li>Verification of participant identity and eligibility.</li>
                    <li>Submission and verification of College ID and government-issued identification documents.</li>
                    <li>Campus entry, security checks and access management.</li>
                    <li>Event, competition, workshop and performance registrations.</li>
                    <li>Accommodation and related administrative arrangements.</li>
                    <li>Participant communication, announcements and support services.</li>
                    <li>Photography, videography, media coverage and festival documentation.</li>
                    <li>Feedback, surveys, complaints and other festival-related interactions.</li>
                </ul>
                <p>
                    This policy applies to students, external participants, visitors, artists, guests and other
                    individuals interacting with official Anwesha 2027 platforms or activities, to the extent their
                    personal information is processed by or on behalf of the festival.
                </p>
            </>
        ),
    },
    {
        id: 'categories-of-information',
        look: 'ledger',
        num: '03',
        group: 'collection',
        title: 'Categories of Information We Collect',
        content: (
            <>
                <p>
                    Depending on the nature of registration and participation, the organising team may collect the
                    following categories of information.
                </p>

                <div>
                    <h3>3.1. Personal and Contact Information</h3>
                    <ul>
                        <li>Full name.</li>
                        <li>Email address.</li>
                        <li>Mobile number and other contact details.</li>
                        <li>Date of birth or age, where required for eligibility or safety purposes.</li>
                        <li>
                            Gender, only where genuinely required for accommodation or other legitimate administrative
                            arrangements.
                        </li>
                        <li>City, state and country of residence, where relevant.</li>
                    </ul>
                </div>

                <div>
                    <h3>3.2. Educational and Institutional Information</h3>
                    <p>For student participants, the following information may be collected:</p>
                    <ul>
                        <li>Name of the educational institution.</li>
                        <li>College or university identification number, where required.</li>
                        <li>Course, programme or academic department, where relevant.</li>
                        <li>College Identity Card (College ID).</li>
                        <li>Other information necessary to establish student status and registration eligibility.</li>
                    </ul>
                </div>

                <div>
                    <h3>3.3. Identity Verification Documents</h3>
                    <p>
                        For identity verification and campus access management, participants may be requested to
                        provide:
                    </p>
                    <ul>
                        <li>A clear soft copy of their valid College Identity Card.</li>
                        <li>A government-issued identity document, where required.</li>
                        <li>
                            Aadhaar-related identification information, where specifically required and lawfully
                            permitted.
                        </li>
                    </ul>
                    <p>
                        <strong>Aadhaar Privacy:</strong> Participants are encouraged to submit Masked Aadhaar wherever
                        Aadhaar verification is required. A full Aadhaar number should not be collected or retained
                        unless there is a specific lawful and necessary basis for doing so. Participants should not
                        share Aadhaar OTPs, biometric information or authentication credentials with festival
                        representatives.
                    </p>
                    <p>
                        The organising team may request additional verification where submitted documents are unclear,
                        inconsistent or insufficient to establish identity.
                    </p>
                </div>

                <div>
                    <h3>3.4. Registration and Transaction Information</h3>
                    <p>Information relating to festival registration and payments may include:</p>
                    <ul>
                        <li>Registration ID and pass details.</li>
                        <li>QR codes and digital entry credentials.</li>
                        <li>Event and competition selections.</li>
                        <li>Accommodation preferences and allotment information.</li>
                        <li>Payment status, transaction reference and payment confirmation.</li>
                        <li>Refund, cancellation or support-related records.</li>
                    </ul>
                    <p>
                        The festival does not intend to collect or store complete debit card, credit card, banking
                        passwords, UPI PINs or other confidential payment authentication credentials.
                    </p>
                </div>

                <div>
                    <h3>3.5. Technical and Usage Information</h3>
                    <p>
                        When participants access official websites or digital platforms, certain technical information
                        may be collected by the relevant platform or service provider, including:
                    </p>
                    <ul>
                        <li>IP address.</li>
                        <li>Browser and device information.</li>
                        <li>Operating system and technical identifiers.</li>
                        <li>Website usage and interaction information.</li>
                        <li>Cookies or similar technologies, where implemented.</li>
                        <li>Security logs and records of access or attempted unauthorised access.</li>
                    </ul>
                    <p>
                        Such information may be used to maintain platform functionality, diagnose technical issues and
                        protect the registration infrastructure.
                    </p>
                </div>

                <div>
                    <h3>3.6. Photographs, Videos and Audio Recordings</h3>
                    <p>During Anwesha 2027, photographs, videos and audio recordings may be captured as part of:</p>
                    <ul>
                        <li>Event documentation.</li>
                        <li>Stage performances and cultural activities.</li>
                        <li>Interviews and interactions.</li>
                        <li>Festival highlights and promotional coverage.</li>
                        <li>Official social media and archival content.</li>
                    </ul>
                    <p>
                        Participants may appear in such recordings when attending publicly accessible festival
                        activities. The use of identifiable photographs or recordings for promotional purposes will be
                        handled in accordance with applicable law and relevant consent requirements.
                    </p>
                </div>
            </>
        ),
    },
    {
        id: 'purposes-of-processing',
        look: 'file',
        num: '04',
        group: 'usage',
        title: 'Purposes for Which Information Is Used',
        content: (
            <>
                <p>Personal information may be processed for the following legitimate festival-related purposes:</p>

                <div data-columns>
                    <div>
                        <h3>4.1. Registration Management</h3>
                        <ul>
                            <li>Creating and maintaining participant registrations.</li>
                            <li>Confirming registration and pass status.</li>
                            <li>Communicating registration-related updates.</li>
                            <li>Managing cancellations, corrections and participant queries.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.2. Identity and Eligibility Verification</h3>
                        <ul>
                            <li>Verifying the identity of registered participants.</li>
                            <li>Confirming student status where applicable.</li>
                            <li>Checking submitted College ID and other identification documents.</li>
                            <li>Preventing duplicate, fraudulent or unauthorised registrations.</li>
                            <li>Ensuring that registration credentials are used by the authorised participant.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.3. Campus Entry and Security</h3>
                        <ul>
                            <li>Managing entry into the IIT Patna campus and designated festival areas.</li>
                            <li>Verifying passes and QR codes.</li>
                            <li>Supporting security checks and access control.</li>
                            <li>Maintaining records necessary for campus administration and incident investigation.</li>
                            <li>Coordinating with authorised institute authorities when required.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.4. Event and Accommodation Management</h3>
                        <ul>
                            <li>Managing registrations for individual events and competitions.</li>
                            <li>Communicating schedules, venues and participation instructions.</li>
                            <li>Managing accommodation eligibility and allotments.</li>
                            <li>Coordinating participant movement and relevant administrative arrangements.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.5. Communication and Support</h3>
                        <ul>
                            <li>Sending registration confirmations and festival announcements.</li>
                            <li>Sharing important information regarding entry, accommodation and event schedules.</li>
                            <li>Responding to participant queries and complaints.</li>
                            <li>Notifying participants about material changes or emergency instructions.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.6. Safety and Incident Management</h3>
                        <ul>
                            <li>Responding to emergencies and security-related incidents.</li>
                            <li>Coordinating with authorised institute personnel.</li>
                            <li>Investigating suspected misuse of registration credentials.</li>
                            <li>Maintaining relevant records for administrative and institutional purposes.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.7. Documentation and Promotion</h3>
                        <ul>
                            <li>Documenting festival activities.</li>
                            <li>Preparing official festival reports and archives.</li>
                            <li>Publishing event highlights and promotional material.</li>
                            <li>Sharing authorised photographs, videos and other festival-related content.</li>
                        </ul>
                    </div>

                    <div>
                        <h3>4.8. Legal and Institutional Compliance</h3>
                        <ul>
                            <li>Complying with applicable laws and regulations.</li>
                            <li>Responding to lawful requests from competent authorities.</li>
                            <li>Addressing institutional administrative requirements.</li>
                            <li>Establishing, exercising or defending legal claims where necessary.</li>
                        </ul>
                    </div>
                </div>

                <p>
                    Personal information shall not be used for purposes unrelated to the stated purposes without an
                    appropriate lawful basis and, where required, additional notice or consent.
                </p>
            </>
        ),
    },
    {
        id: 'aadhaar-and-college-id',
        look: 'card',
        num: '05',
        group: 'usage',
        title: 'Aadhaar and College ID Information',
        content: (
            <>
                <p>
                    The organising team recognises that identity documents contain sensitive personal details and
                    therefore aims to handle them with particular care.
                </p>
                <div>
                    <h3>5.1. College Identity Card</h3>
                    <p>College ID information may be used to:</p>
                    <ul>
                        <li>Verify student status and institutional affiliation.</li>
                        <li>Confirm the identity of registered student participants.</li>
                        <li>Match the submitted document with the participant during physical verification.</li>
                        <li>Support registration and campus access management.</li>
                    </ul>
                </div>
                <div>
                    <h3>5.2. Aadhaar Information</h3>
                    <p>
                        Where Aadhaar is requested for identity verification, participants are encouraged to submit a
                        Masked Aadhaar document, which conceals the first eight digits of the Aadhaar number.
                    </p>
                    <p>The organising team will seek to:</p>
                    <ul>
                        <li>Avoid unnecessary collection of complete Aadhaar numbers.</li>
                        <li>Restrict access to Aadhaar-related information.</li>
                        <li>Use Aadhaar-related information only for the stated verification purpose.</li>
                        <li>Avoid requesting Aadhaar OTPs, biometrics or authentication credentials.</li>
                        <li>Avoid retaining Aadhaar information longer than necessary.</li>
                    </ul>
                    <p>
                        Submission of Aadhaar information shall be subject to applicable legal requirements and the
                        verification process approved by the competent authorities.
                    </p>
                </div>
                <div>
                    <h3>5.3. Document Handling</h3>
                    <p>
                        Participants should ensure that the identification documents submitted are genuine, readable and
                        belong to them.
                    </p>
                    <p>
                        The organising team shall take reasonable steps to prevent unauthorised access, disclosure,
                        alteration or misuse of submitted identification documents.
                    </p>
                </div>
            </>
        ),
    },
    {
        id: 'consent-and-choices',
        look: 'bare',
        num: '06',
        group: 'usage',
        title: 'Consent and Participant Choices',
        content: (
            <>
                <p>
                    Where consent is required for the processing of personal information, the organising team shall seek
                    consent through an appropriate registration interface or other suitable communication mechanism.
                </p>
                <p>Participants should be informed about:</p>
                <ul>
                    <li>The categories of personal information being collected.</li>
                    <li>The specific purposes for which the information is required.</li>
                    <li>Whether providing particular information is mandatory or optional.</li>
                    <li>The consequences, if any, of not providing information necessary for a particular service.</li>
                    <li>The available method for withdrawing consent or submitting a privacy-related request.</li>
                </ul>
                <p>
                    Where consent is withdrawn, the organising team shall assess the request and cease the relevant
                    processing where required, subject to applicable legal obligations and any other lawful basis for
                    continued processing.
                </p>
                <p>
                    Withdrawal of consent may affect the ability to provide services that depend on the relevant
                    information, such as registration verification or accommodation allocation.
                </p>
                <p>
                    Photography and promotional communication shall be handled separately from information strictly
                    required to process a participant&apos;s registration, wherever separate consent is legally
                    required.
                </p>
            </>
        ),
    },
    {
        id: 'sharing-and-disclosure',
        look: 'ledger',
        num: '07',
        group: 'usage',
        title: 'Sharing and Disclosure of Information',
        content: (
            <>
                <p>
                    Anwesha 2027 does not intend to sell participants&apos; personal information or make it available to
                    unrelated third parties for independent commercial marketing.
                </p>
                <p>
                    Information may be shared with the following categories of authorised recipients, where necessary
                    for the stated purposes:
                </p>
                <div data-columns>
                    <div>
                        <h3>7.1. IIT Patna Authorities</h3>
                        <p>
                            Relevant information may be shared with authorised institute departments, administrative
                            personnel, campus security and other competent authorities for registration, verification,
                            campus access, safety and institutional administration.
                        </p>
                    </div>
                    <div>
                        <h3>7.2. Organising Committee and Authorised Volunteers</h3>
                        <p>
                            Designated members of the organising committee and authorised personnel may access the
                            minimum information necessary to perform their assigned responsibilities.
                        </p>
                    </div>
                    <div>
                        <h3>7.3. Technology and Service Providers</h3>
                        <p>Information may be processed by authorised third-party service providers supporting:</p>
                        <ul>
                            <li>Registration and ticketing platforms.</li>
                            <li>Website hosting and infrastructure.</li>
                            <li>Payment processing.</li>
                            <li>Communication and notification systems.</li>
                            <li>Data storage and technical support.</li>
                            <li>Security and access management.</li>
                        </ul>
                        <p>
                            Such providers should be engaged under appropriate contractual or institutional arrangements
                            and should process information only for authorised purposes.
                        </p>
                    </div>
                    <div>
                        <div>
                            <h3>7.4. Accommodation and Event Administration</h3>
                            <p>
                                Relevant participant information may be shared with authorised personnel responsible for
                                accommodation, event coordination, venue management and participant support.
                            </p>
                        </div>
                        <div>
                            <h3>7.5. Legal and Regulatory Authorities</h3>
                            <p>
                                Information may be disclosed where required by applicable law, a valid legal process, a
                                lawful direction or a request from a competent authority.
                            </p>
                        </div>
                        <div>
                            <h3>7.6. Emergency Situations</h3>
                            <p>
                                Relevant information may be shared with authorised emergency responders or institute
                                personnel where reasonably necessary to protect an individual&apos;s safety or respond
                                to an emergency.
                            </p>
                        </div>
                    </div>
                </div>
            </>
        ),
    },
    {
        id: 'data-storage-and-retention',
        look: 'file',
        num: '08',
        group: 'security',
        title: 'Data Storage and Retention',
        content: (
            <>
                <p>
                    Personal information shall be retained only for as long as reasonably necessary to fulfil the
                    purposes for which it was collected, comply with applicable legal requirements and address
                    legitimate institutional or administrative needs.
                </p>
                <p>Different categories of information may have different retention periods.</p>
                <div>
                    <table>
                        <thead>
                            <tr>
                                <th>Category of Information</th>
                                <th>Intended Retention Approach</th>
                            </tr>
                        </thead>
                        <tbody>
                            {RETENTION_ROWS.map(([category, approach]) => (
                                <tr key={category}>
                                    <td>{category}</td>
                                    <td>{approach}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p>
                    Once information is no longer required, reasonable steps shall be taken to securely delete,
                    anonymise or otherwise dispose of it, subject to applicable legal and institutional retention
                    requirements.
                </p>
                <p>
                    Note: Specific retention periods and deletion schedules shall be determined and approved by the
                    competent institute authorities before publication of this policy.
                </p>
            </>
        ),
    },
    {
        id: 'data-security-and-protection',
        look: 'ledger',
        num: '09',
        group: 'security',
        title: 'Data Security and Protection',
        content: (
            <>
                <div data-columns>
                    <div>
                        <p>
                            The organising team shall take reasonable technical, organisational and administrative
                            measures to protect personal information against:
                        </p>
                        <ul>
                            <li>Unauthorised access.</li>
                            <li>Accidental or unlawful disclosure.</li>
                            <li>Loss, destruction or alteration.</li>
                            <li>Unauthorised copying or distribution.</li>
                            <li>Misuse of registration and identification documents.</li>
                            <li>Unauthorised access to registration platforms and databases.</li>
                        </ul>
                    </div>
                    <div>
                        <p>
                            Depending on the systems and arrangements approved for the festival, safeguards may include:
                        </p>
                        <ul>
                            <li>Access restrictions based on assigned responsibilities.</li>
                            <li>Password-protected systems and secure authentication.</li>
                            <li>Encryption or masking of personal information where appropriate.</li>
                            <li>Secure transmission and storage of documents.</li>
                            <li>Monitoring of access to registration information.</li>
                            <li>Regular review of authorised access.</li>
                            <li>Secure deletion of information when no longer required.</li>
                            <li>Appropriate security arrangements with third-party service providers.</li>
                        </ul>
                    </div>
                </div>
                <p>
                    Access to identification documents, particularly College ID and Aadhaar-related information, shall
                    be limited to personnel who require such information for authorised verification or administration.
                </p>
                <p>
                    Although reasonable safeguards will be implemented, no electronic system or method of data
                    transmission can be guaranteed to be completely secure.
                </p>
            </>
        ),
    },
    {
        id: 'data-breach-and-incidents',
        look: 'card',
        num: '10',
        group: 'security',
        title: 'Data Breach and Security Incidents',
        content: (
            <>
                <p>
                    In the event of a suspected or confirmed incident involving unauthorised access, disclosure, loss,
                    alteration or misuse of personal information, the organising team shall coordinate with the
                    appropriate institute authorities and relevant service providers to assess and address the incident.
                </p>
                <p>Depending on the nature and applicable legal requirements, appropriate measures may include:</p>
                <ul>
                    <li>Investigating the incident.</li>
                    <li>Restricting or disabling compromised access.</li>
                    <li>Taking steps to contain and mitigate the impact.</li>
                    <li>Securing affected systems and information.</li>
                    <li>Notifying affected individuals and competent authorities where required by applicable law.</li>
                    <li>Implementing corrective measures to reduce the likelihood of recurrence.</li>
                </ul>
                <p>
                    Participants may report suspected misuse or unauthorised disclosure of their information through the
                    contact details provided in this policy.
                </p>
            </>
        ),
    },
    {
        id: 'cookies-and-technologies',
        look: 'letter',
        art: 'bird',
        num: '11',
        group: 'security',
        title: 'Cookies and Website Technologies',
        content: (
            <>
                <p>
                    The official Anwesha 2027 website or registration portal may use cookies and similar technologies to
                    support website functionality and improve the user experience.
                </p>
                <p>These technologies may be used for:</p>
                <ul>
                    <li>Maintaining registration sessions.</li>
                    <li>Remembering relevant website preferences.</li>
                    <li>Improving website performance.</li>
                    <li>Diagnosing technical issues.</li>
                    <li>Maintaining platform security.</li>
                    <li>Understanding general website usage, where analytics tools are implemented.</li>
                </ul>
                <p>
                    Where non-essential cookies or tracking technologies are used, appropriate information and choices
                    shall be provided in accordance with applicable requirements.
                </p>
                <p>
                    Participants may manage cookie preferences through available website controls or their browser
                    settings. Disabling certain cookies may affect some website functions.
                </p>
            </>
        ),
    },
    {
        id: 'photography-and-promotional-content',
        look: 'ticket',
        art: 'camera',
        num: '12',
        group: 'security',
        title: 'Photography, Videography and Promotional Content',
        content: (
            <>
                <p>Anwesha 2027 may capture photographs, videos and audio recordings during festival activities.</p>
                <p>
                    Such material may be used for official documentation, event reports, archival purposes, festival
                    highlights, social media publications and promotional communication.
                </p>
                <p>
                    Where separate consent is required for identifiable promotional use, the appropriate consent
                    mechanism shall be provided.
                </p>
                <p>
                    Participants who have concerns regarding the use of identifiable photographs or recordings may
                    contact the organising committee. Requests shall be assessed in light of applicable law, the nature
                    of the recording, the purpose of its use and any relevant institutional requirements.
                </p>
                <p>
                    This section does not create an unrestricted right to remove every image or recording in which a
                    participant may appear, particularly where the material forms part of general crowd or event
                    documentation.
                </p>
            </>
        ),
    },
    {
        id: 'minors-below-18',
        look: 'bare',
        num: '13',
        group: 'rights',
        title: 'Minors and Participants Below 18 Years of Age',
        content: (
            <>
                <p>
                    Participants below the age of 18 may be subject to additional privacy and safeguarding requirements.
                </p>
                <p>
                    Where applicable, registration or participation may require verification of a parent or lawful
                    guardian&apos;s consent.
                </p>
                <p>
                    The organising team shall handle information relating to minors in accordance with applicable laws,
                    institutional policies and approved safeguarding procedures.
                </p>
                <p>
                    The collection and use of personal information relating to minors shall be limited to what is
                    necessary for registration, safety, verification and other authorised festival-related purposes.
                </p>
            </>
        ),
    },
    {
        id: 'participant-rights-and-requests',
        look: 'ledger',
        num: '14',
        group: 'rights',
        title: 'Participant Rights and Privacy Requests',
        content: (
            <>
                <p>Subject to applicable law and the legal framework in force, participants may have the right to:</p>
                <ul>
                    <li>Request information about the personal data being processed.</li>
                    <li>Request correction of inaccurate or incomplete personal information.</li>
                    <li>Request updating of their registration information.</li>
                    <li>
                        Request deletion of personal information where retention is no longer necessary or legally
                        required.
                    </li>
                    <li>Withdraw consent where processing is based on consent.</li>
                    <li>Raise concerns regarding the use or disclosure of their information.</li>
                    <li>Submit a grievance or privacy-related complaint through the designated contact channel.</li>
                </ul>
                <p>Requests shall be reviewed by the designated privacy contact or authorised institute personnel.</p>
                <p>
                    Certain requests may be subject to verification of the participant&apos;s identity. The organising
                    team may retain information where required by law, institutional policy or legitimate administrative
                    requirements.
                </p>
            </>
        ),
    },
    {
        id: 'third-party-websites',
        look: 'letter',
        num: '15',
        group: 'rights',
        title: 'Third-Party Websites and Services',
        content: (
            <>
                <p>
                    The official Anwesha 2027 website or registration platform may contain links to external websites,
                    payment gateways, social media platforms or other third-party services.
                </p>
                <p>These services may operate under their own privacy policies and terms of use.</p>
                <p>
                    Anwesha 2027 does not control the independent privacy practices of external platforms. Participants
                    are encouraged to review the relevant privacy policies before submitting information directly to
                    such services.
                </p>
            </>
        ),
    },
    {
        id: 'changes-to-policy',
        look: 'ticket',
        art: 'statue',
        num: '16',
        group: 'rights',
        title: 'Changes to This Privacy Policy',
        content: (
            <>
                <p>
                    The organising committee reserves the right to review, modify or update this Privacy Policy when
                    necessary to reflect:
                </p>
                <ul>
                    <li>Changes in festival operations.</li>
                    <li>Changes in registration or verification procedures.</li>
                    <li>Changes in technology and service providers.</li>
                    <li>Updates to institutional policies.</li>
                    <li>Changes in applicable laws or regulatory requirements.</li>
                </ul>
                <p>
                    The latest version shall be published through the official Anwesha 2027 website or registration
                    platform.
                </p>
                <p>
                    Participants are encouraged to review the policy periodically, particularly before submitting
                    personal information.
                </p>
                <p>
                    Any material change affecting the purposes or manner of processing personal information shall be
                    communicated through appropriate channels wherever required.
                </p>
            </>
        ),
    },
    {
        id: 'queries-and-grievances',
        look: 'file',
        num: '17',
        group: 'rights',
        title: 'Privacy-Related Queries and Grievances',
        content: (
            <>
                <p>
                    Participants who have questions, concerns or complaints regarding the collection, use, storage or
                    handling of their personal information may approach the Anwesha Organising Committee through the
                    official communication channels published on the Anwesha 2027 website or registration portal (or via
                    our <Link href="/contact">Contact Page</Link>
                    ).
                </p>
                <p>
                    Any privacy-related concern received by the organising committee shall be forwarded to the
                    appropriate authorised personnel or competent authorities at IIT Patna for review and necessary
                    action.
                </p>
                <p>
                    Participants are advised to mention their registration ID, where available, when submitting a query.
                    They should not share complete Aadhaar numbers, OTPs, passwords or other confidential authentication
                    information through ordinary communication channels.
                </p>
                <p>
                    Official contact details for privacy-related queries and grievances will be published once the
                    relevant institutional arrangements have been finalised.
                </p>
            </>
        ),
    },
    {
        id: 'applicable-law',
        look: 'poster',
        num: '18',
        group: 'rights',
        title: 'Applicable Law',
        content: (
            <>
                <p>
                    This Privacy Policy shall be interpreted in accordance with the laws of India and applicable
                    policies and directions of the Indian Institute of Technology Patna.
                </p>
                <p>
                    The organising team intends to align its personal data handling practices with the Digital Personal
                    Data Protection Act, 2023, the Digital Personal Data Protection Rules, 2025, to the extent
                    applicable and in force, and other relevant legal requirements.
                </p>
                <p>
                    Where any provision of this policy conflicts with applicable law or a binding direction of a
                    competent authority, the applicable law or direction shall prevail.
                </p>
            </>
        ),
    },
]
