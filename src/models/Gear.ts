import { push, ref, remove, set, update } from 'firebase/database';

import ServiceTicket from '@/src/models/ServiceTicket';

import requestDBUpdate from '@/src/services/DBUpdateHandler';
import rtdb from '@/src/services/DBConfig';

export type GearContainer = {
	infrastructure: Gear[];
	laserFixtures: Gear[];
	lxFixtures: Gear[];
	sfx: Gear[];
	showControl: Gear[];
	cable: Gear[];
}

export type PurchaseDate = {
	qty: number, 
	date: number, 
	cost: number, 
	location: string, 
	notes: string
}

export default class Gear {
	name: string;
	includes: string[];
	avgPurchaseCost: number;
	rentalCost: number;
	powerDraw: number;
	qtyOwned: number;
	serviceTickets: ServiceTicket[];
	notes: string;
	purchaseDates: PurchaseDate[];
	locations: {qty: number, location: string}[];
	key: string;

	constructor(args: {
		name: string,
		includes: string[],
		avgPurchaseCost: number,
		rentalCost: number,
		powerDraw: number,
		qtyOwned: number,
		serviceTickets: ServiceTicket[],
		notes: string | undefined,
		purchaseDates: PurchaseDate[],
		locations: {qty: number, location: string}[],
		key: string
	}) {
		this.name = args.name;
		this.includes = args.includes || [];
		this.avgPurchaseCost = args.avgPurchaseCost;
		this.rentalCost = args.rentalCost;
		this.powerDraw = args.powerDraw;
		this.qtyOwned = args.qtyOwned;
		this.serviceTickets = args.serviceTickets ? args.serviceTickets.map(ticket => new ServiceTicket(ticket)) : [];
		this.notes = args.notes || '';
		this.purchaseDates = args.purchaseDates || [];
		this.locations = args.locations || [];
		this.key = args.key || '';
	}

	deleteTicket = (ticket: ServiceTicket) => {
		this.serviceTickets.splice(this.serviceTickets.indexOf(ticket), 1);
		set(ref(rtdb, `GearContainer/${this.key}/serviceTickets`), this.serviceTickets.splice(this.serviceTickets.indexOf(ticket), 1));
		requestDBUpdate();
	}

	addTicket = (ticket: ServiceTicket) => {
		this.serviceTickets.push(ticket);
		set(ref(rtdb, `GearContainer/${this.key}/serviceTickets`), [...this.serviceTickets, ticket]);
	}

	addToContainer = (container: keyof GearContainer) => {
		push(ref(rtdb, `GearContainer/${container}`), Object.fromEntries(Object.entries(this).filter(entry => typeof entry[1] != 'function' && entry[0] != 'key')));
		requestDBUpdate();
	}

	addQty = (qty: number, cost: number, location: string, notes: string) => {
		const newQtyOwned = this.qtyOwned + qty;
		this.avgPurchaseCost = newQtyOwned > 0
			? (this.qtyOwned * this.avgPurchaseCost + cost) / newQtyOwned
			: 0;
		this.qtyOwned = newQtyOwned;
		this.purchaseDates.push({qty: qty, date: new Date().getTime(), cost: cost, location: location, notes: notes});
		if (!this.locations.map(loc => loc.location).includes(location)) {
			this.locations.push({qty: qty, location: location});
		} else {
			this.locations.forEach(loc => {if (loc.location === location) {loc.qty += qty;}});
		}

		set(ref(rtdb, `GearContainer/${this.key}`), Object.fromEntries(Object.entries(this).filter(entry => typeof entry[1] != 'function' && entry[0] != 'key')));
		requestDBUpdate();
	}

	updateDetails = async (details: Pick<Gear, 'notes' | 'rentalCost' | 'powerDraw'>) => {
		await update(ref(rtdb, `GearContainer/${this.key}`), details);
		this.notes = details.notes;
		this.rentalCost = details.rentalCost;
		this.powerDraw = details.powerDraw;
		requestDBUpdate();
	}

	deleteQty = (qty: number, location: string) => {
		if (qty === this.qtyOwned) {
			remove(ref(rtdb, `GearContainer/${this.key}`));
		} else {
			this.qtyOwned -= qty;
			this.locations.forEach(loc => {if (loc.location === location) {loc.qty -= qty;}});
			set(ref(rtdb, `GearContainer/${this.key}`), Object.fromEntries(Object.entries(this).filter(entry => typeof entry[1] != 'function' && entry[0] != 'key')));
		}
		requestDBUpdate();
	}
}