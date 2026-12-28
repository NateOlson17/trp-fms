import { push, ref, remove, set } from 'firebase/database';

import Gear, { GearCategory, GearContainer, GEAR_CATEGORIES } from '@/src/models/Gear';

import { COLORS, useMasterTechs } from '@/src/globals';

import requestDBUpdate from '@/src/services/DBUpdateHandler';
import rtdb from '@/src/services/DBConfig';


export type Cost = {
	name: string,
	amount: number,
	notes: string
}

export class STATUS {
	static readonly RESERVED  = new STATUS(0, COLORS.RED, 'RESERVED');
	static readonly QUOTED  = new STATUS(1, COLORS.YELLOW, 'QUOTED');
	static readonly CONFIRMED  = new STATUS(2, COLORS.GREEN, 'CONFIRMED');
	static readonly OUTBOUNDED  = new STATUS(3, COLORS.LIGHT_GRAY, 'OUTBOUNDED');
	static readonly INBOUNDED  = new STATUS(4, COLORS.RED, 'INBOUNDED');
	static readonly INVOICED  = new STATUS(5, COLORS.YELLOW, 'INVOICED');
	static readonly PAID  = new STATUS(6, COLORS.GREEN, 'PAID');
  	
	private constructor(public readonly step: number, public readonly color: string, public readonly name: string) {}
}

export type GearList = {qty: number, gear: Gear}[];
export type GearListContainer = Record<GearCategory, GearList>;
export const EVENT_GEAR_CATEGORY_KEYS = ['LX', 'LSR', 'VDO', 'AX', 'MISC'] as const;
export type EventGearCategory = typeof EVENT_GEAR_CATEGORY_KEYS[number];
export type EventGearItem = {qty: number, key: string, category?: EventGearCategory};

export default class Event {
	name: string;
	location: string;
	client: string;
	manager: string;
	contact: string;
	contactInfo: string;

	startDate: number;
	endDate: number;

	quotePrice: number;
	invoicePrice: number;

	gear: EventGearItem[];
	techs: {tech: string, rate: number, paid: boolean}[];

	dateQuoted: number;
	dateConfirmed: number;
	dateInvoiced: number;
	datePaid: number;

	ROD: {item: string, time: number}[];

	subrentals: Cost[];

	otherCosts: Cost[];
	
	outboundNotes: string;
	inboundNotes: string;
	notes: string;

	status: STATUS;
	flagged: boolean;

	shop: string;

	key: string;

	constructor(args: {
		name: string,
		location: string,
		client: string,
		manager: string,
		contact: string,
		contactInfo: string,


		startDate: number,
		endDate: number,

		quotePrice?: number,
		invoicePrice?: number,

		gear?: EventGearItem[],
		techs?: {tech: string, rate: number, paid: boolean}[],

		dateQuoted?: number,
		dateConfirmed?: number,
		dateInvoiced?: number,
		datePaid?: number,

		ROD?: {item: string, time: number}[],

		subrentals?: Cost[],

		otherCosts?: Cost[],
						
		outboundNotes?: string,
		inboundNotes?: string,
		notes?: string,

		status?: STATUS,
		flagged?: boolean,

		shop?: string,

		key?: string
	}) {
		this.name = args.name || '';
		this.location = args.location || '';
		this.client = args.client || '';
		this.manager = args.manager;
		this.contact = args.contact || '';
		this.contactInfo = args.contactInfo || '';

		this.startDate = args.startDate || 0;
		this.endDate = args.endDate || 0;

		this.quotePrice = args.quotePrice || 0;
		this.invoicePrice = args.invoicePrice || 0;

		this.gear = args.gear ? args.gear : [];
		this.techs = args.techs || [];


		this.dateQuoted = args.dateQuoted || 0;
		this.dateConfirmed = args.dateConfirmed || 0;
		this.dateInvoiced = args.dateInvoiced || 0;
		this.datePaid = args.datePaid || 0; 

		this.ROD = args.ROD || [];

		this.subrentals = args.subrentals || [];

		this.otherCosts = args.otherCosts || [];
		
		this.outboundNotes= args.outboundNotes || '';
		this.inboundNotes = args.inboundNotes || '';
		this.notes = args.notes || '';

		this.status = args.status || STATUS.RESERVED;
		this.flagged = args.flagged || false;

		this.shop = args.shop || 'CO';

		this.key = args.key || '';
	}

	pushToDB = async () => {
		await push(ref(rtdb, 'EventContainer/'), Object.fromEntries(Object.entries(this).filter(entry => entry[1] && typeof entry[1] != 'function' && entry[0] != 'key')));
		requestDBUpdate();
	}

	getGear = (category: EventGearCategory, gearContainer: GearContainer): GearList =>
		this.gear.reduce<GearList>((gearList, eventGear) => {
			if (eventGear.category !== category) return gearList;
			const gear = GEAR_CATEGORIES
				.flatMap(gearCategory => gearContainer[gearCategory])
				.find(item => item.key === eventGear.key);
			if (gear) gearList.push({qty: eventGear.qty, gear});
			return gearList;
		}, []);

	setGear = async (category: EventGearCategory, gearList: GearList) => {
		const newGear: EventGearItem[] = [
			...this.gear.filter(item => item.category !== category),
			...gearList.map(item => ({qty: item.qty, key: item.gear.key, category}))
		];
		await set(ref(rtdb, `EventContainer/${this.key}/gear`), newGear);
		this.gear = newGear;
		requestDBUpdate();
	}

	deleteGear = async (category: EventGearCategory, gearItem: GearList[number]) => {
		const itemIndex = this.gear.findIndex(item =>
			item.category === category && item.key === gearItem.gear.key && item.qty === gearItem.qty
		);
		if (itemIndex < 0) throw new Error('This gear item is no longer on the event.');

		const newGear = this.gear.filter((_, index) => index !== itemIndex);
		await set(ref(rtdb, `EventContainer/${this.key}/gear`), newGear);
		this.gear = newGear;
		requestDBUpdate();
	}

	setStatus = async (newStatus: STATUS) => {
		await set(ref(rtdb, `EventContainer/${this.key}/status`), newStatus);
		this.status = newStatus;
		requestDBUpdate();
	}

	delete = async () => {
		await remove(ref(rtdb, `EventContainer/${this.key}`));
		requestDBUpdate();
	}

	getManager = () => useMasterTechs().find(t => t.key === this.manager);
}