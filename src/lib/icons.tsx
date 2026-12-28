import React from 'react';

const createIcon = (path: React.ReactNode, viewBox = "0 0 24 24") => {
  const IconComponent = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox={viewBox} {...props}>
      {path}
    </svg>
  );
  IconComponent.displayName = 'IconComponent';
  return IconComponent;
};

const createStrokeIcon = (path: React.ReactNode) => {
  const StrokeIconComponent = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      {path}
    </svg>
  );
  StrokeIconComponent.displayName = 'StrokeIconComponent';
  return StrokeIconComponent;
};

export const ShareIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />);
ShareIcon.displayName = 'ShareIcon';

export const FacebookIcon = createIcon(<path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>);
FacebookIcon.displayName = 'FacebookIcon';

export const CopyIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />);
CopyIcon.displayName = 'CopyIcon';

export const CheckIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />);
CheckIcon.displayName = 'CheckIcon';

export const CartIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" d="M2 3h3l3 13h11l3-10H6 M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0 M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0" />);
CartIcon.displayName = 'CartIcon';

export const SearchIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />);
SearchIcon.displayName = 'SearchIcon';

// App tiles in the services' own colours, so they read the same on orange and dark buttons.
// Glyphs: Simple Icons (CC0).
const createAppIcon = (color: string, d: string) => {
  const AppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden {...props}>
      <rect width="24" height="24" rx="5.5" fill={color} />
      <path fill="#fff" transform="translate(3.6 3.6) scale(.7)" d={d} />
    </svg>
  );
  AppIcon.displayName = 'AppIcon';
  return AppIcon;
};

export const WhatsAppIcon = createAppIcon('#25D366', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z');
WhatsAppIcon.displayName = 'WhatsAppIcon';

export const ViberIcon = createAppIcon('#7360F2', 'M11.4 0C9.473.028 5.333.344 3.02 2.467 1.302 4.187.696 6.7.633 9.817.57 12.933.488 18.776 6.12 20.36h.003l-.004 2.416s-.037.977.61 1.177c.777.242 1.234-.5 1.98-1.302.407-.44.972-1.084 1.397-1.58 3.85.326 6.812-.416 7.15-.525.776-.252 5.176-.816 5.892-6.657.74-6.02-.36-9.83-2.34-11.546-.596-.55-3.006-2.3-8.375-2.323 0 0-.395-.025-1.037-.017zm.058 1.693c.545-.004.88.017.88.017 4.542.02 6.717 1.388 7.222 1.846 1.675 1.435 2.53 4.868 1.906 9.897v.002c-.604 4.878-4.174 5.184-4.832 5.395-.28.09-2.882.737-6.153.524 0 0-2.436 2.94-3.197 3.704-.12.12-.26.167-.352.144-.13-.033-.166-.188-.165-.414l.02-4.018c-4.762-1.32-4.485-6.292-4.43-8.895.054-2.604.543-4.738 1.996-6.173 1.96-1.773 5.474-2.018 7.11-2.03zm.38 2.602c-.167 0-.303.135-.304.302 0 .167.133.303.3.305 1.624.01 2.946.537 4.028 1.592 1.073 1.046 1.62 2.468 1.633 4.334.002.167.14.3.307.3.166-.002.3-.138.3-.304-.014-1.984-.618-3.596-1.816-4.764-1.19-1.16-2.692-1.753-4.447-1.765zm-3.96.695c-.19-.032-.4.005-.616.117l-.01.002c-.43.247-.816.562-1.146.932-.002.004-.006.004-.008.008-.267.323-.42.638-.46.948-.008.046-.01.093-.007.14 0 .136.022.27.065.4l.013.01c.135.48.473 1.276 1.205 2.604.42.768.903 1.5 1.446 2.186.27.344.56.673.87.984l.132.132c.31.308.64.6.984.87.686.543 1.418 1.027 2.186 1.447 1.328.733 2.126 1.07 2.604 1.206l.01.014c.13.042.265.064.402.063.046.002.092 0 .138-.008.31-.036.627-.19.948-.46.004 0 .003-.002.008-.005.37-.33.683-.72.93-1.148l.003-.01c.225-.432.15-.842-.18-1.12-.004 0-.698-.58-1.037-.83-.36-.255-.73-.492-1.113-.71-.51-.285-1.032-.106-1.248.174l-.447.564c-.23.283-.657.246-.657.246-3.12-.796-3.955-3.955-3.955-3.955s-.037-.426.248-.656l.563-.448c.277-.215.456-.737.17-1.248-.217-.383-.454-.756-.71-1.115-.25-.34-.826-1.033-.83-1.035-.137-.165-.31-.265-.502-.297zm4.49.88c-.158.002-.29.124-.3.282-.01.167.115.312.282.324 1.16.085 2.017.466 2.645 1.15.63.688.93 1.524.906 2.57-.002.168.13.306.3.31.166.003.305-.13.31-.297.025-1.175-.334-2.193-1.067-2.994-.74-.81-1.777-1.253-3.05-1.346h-.024zm.463 1.63c-.16.002-.29.127-.3.287-.008.167.12.31.288.32.523.028.875.175 1.113.422.24.245.388.62.416 1.164.01.167.15.295.318.287.167-.008.295-.15.287-.317-.03-.644-.215-1.178-.58-1.557-.367-.378-.893-.574-1.52-.607h-.018z');
ViberIcon.displayName = 'ViberIcon';

export const AdminIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />);
AdminIcon.displayName = 'AdminIcon';
export const HomeIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" d="M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9" />);
HomeIcon.displayName = 'HomeIcon';
export const CatalogIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" />);
CatalogIcon.displayName = 'CatalogIcon';
export const ManualIcon = createIcon(<path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>);
ManualIcon.displayName = 'ManualIcon';
export const CogIcon = createIcon(<><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></>);
CogIcon.displayName = 'CogIcon';
export const ContactIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M21.75 8.25v7.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25v-7.5m19.5 0A2.25 2.25 0 0019.5 6H4.5a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0l-7.5-4.615A2.25 2.25 0 012.25 8.493V8.25" />);
ContactIcon.displayName = 'ContactIcon';
export const OlxIcon = createIcon(<><circle cx="12" cy="12" r="10"/><path fill="#000" d="M7 9.5C7 8.119 8.119 7 9.5 7S12 8.119 12 9.5 10.881 12 9.5 12 7 10.881 7 9.5zm5 0C12 8.119 13.119 7 14.5 7S17 8.119 17 9.5 15.881 12 14.5 12 12 10.881 12 9.5zM7.5 15l1.5 2h6.5l1.5-2z"/></>);
OlxIcon.displayName = 'OlxIcon';

export const FilterIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />);
FilterIcon.displayName = 'FilterIcon';

export const MinusIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />);
MinusIcon.displayName = 'MinusIcon';

export const PlusIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />);
PlusIcon.displayName = 'PlusIcon';

export const TrashIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />);
TrashIcon.displayName = 'TrashIcon';

export const ShoppingBagIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />);
ShoppingBagIcon.displayName = 'ShoppingBagIcon';

export const ArrowLeftIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />);
ArrowLeftIcon.displayName = 'ArrowLeftIcon';

export const XIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const PhoneIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" d="M6.8 3H4.5A1.5 1.5 0 0 0 3 4.6C3.6 13.5 10.5 20.4 19.4 21a1.5 1.5 0 0 0 1.6-1.5v-2.4a1.6 1.6 0 0 0-1-1.5l-3.4-1.4a1.5 1.5 0 0 0-1.6.3l-1.4 1.4a15 15 0 0 1-5.5-5.5L9.5 9a1.5 1.5 0 0 0 .3-1.6L8.4 4a1.7 1.7 0 0 0-1.6-1Z" />);

export const ArrowRightIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" d="M4 12h16m-7-7 7 7-7 7" />);

export const ChatIcon = createStrokeIcon(<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9"
  d="M5 3.5h14a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-8l-6 4v-4A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5ZM7 9h10M7 13h6"/>);
