import {HERO_UPGRADES, MAX_UPGRADE_RANK, upgradePrice, upgradeRank, type HeroUpgrade} from '../content/hero-upgrades';
import {menuPortraitPosition} from '../content/hero-art.js';

const formatBonus = (amount:number) => amount.toLocaleString('en', {
  maximumFractionDigits: 2, signDisplay: 'exceptZero'
});

type ShopHero = {id:string; name:string; country:string; color:string; frame:number; flag:string};
type ShopState = {coins:number; levels:unknown; owned:boolean};
type ShopOptions = {
  heroes:ShopHero[];
  selectedHero:()=>string;
  read:(id:string)=>ShopState;
  buy:(id:string, upgrade:HeroUpgrade, price:number)=>Promise<string>;
  signal:AbortSignal;
};

export function installUpgradeShop({heroes, selectedHero, read, buy, signal}:ShopOptions) {
  const shop = document.querySelector<HTMLDialogElement>('#upgradeShop')!;
  const select = document.querySelector<HTMLSelectElement>('#shopHero')!;
  const back = shop.querySelector<HTMLButtonElement>('#shopBack')!;
  const grid = document.querySelector('#shopGrid')!;
  const sprite = document.querySelector<HTMLElement>('#shopSprite')!;
  const coins = document.querySelector('#shopCoins')!;
  const availability = document.querySelector('#shopAvailability')!;
  const status = document.querySelector('#shopStatus')!;
  const options = {signal};
  let buying = false;
  select.replaceChildren(...heroes.map(hero=>new Option(hero.name+' · '+hero.country, hero.id)));

  grid.replaceChildren();
  const cards = HERO_UPGRADES.map((upgrade,index)=>{
    const card = document.createElement('article');
    card.className = 'shop-card';
    card.innerHTML = `
      <span class="shop-stat-icon" aria-hidden="true"><i></i></span>
      <div class="shop-stat">
        <h3>${upgrade.name}</h3>
        <p class="shop-bonus" id="shop-bonus-${upgrade.id}"></p>
        <div class="shop-progress">
          <span class="shop-pips" aria-hidden="true">${'<i></i>'.repeat(MAX_UPGRADE_RANK)}</span>
          <span class="shop-rank"></span>
        </div>
      </div>
      <div class="shop-action">
        <button class="shop-buy" type="button" data-upgrade="${upgrade.id}" aria-describedby="shop-bonus-${upgrade.id}">
          <i class="shop-coin" aria-hidden="true"></i><span></span>
        </button>
        <small class="shop-shortfall"></small>
      </div>`;
    card.style.setProperty('--icon-position', (index%3)*50+'% '+Math.floor(index/3)*50+'%');
    const button = card.querySelector<HTMLButtonElement>('button')!;
    const priceText = button.querySelector('span')!;
    const rankText = card.querySelector('.shop-rank')!;
    const bonusText = card.querySelector('.shop-bonus')!;
    const shortfallText = card.querySelector('.shop-shortfall')!;
    const pips = card.querySelectorAll('.shop-pips i');
    button.addEventListener('click',async()=>{
      if (!shop.open || button.disabled || buying) return;
      const hero = select.value;
      buying = true;
      let result;
      try {
        result = await buy(hero, upgrade, Number(button.dataset.price));
      } catch {
        result = 'The purchase could not be saved. Try again.';
      } finally {
        buying = false;
      }
      refresh();
      if (!shop.open || select.value !== hero) return;
      status.textContent = result;
      if (button.disabled && (document.activeElement === button || document.activeElement === document.body)) {
        const next = cards.find(({button})=>!button.disabled)?.button ?? (select.disabled ? back : select);
        next.focus();
      }
    },options);
    grid.append(card);
    return {upgrade,card,button,priceText,rankText,bonusText,shortfallText,pips};
  });

  function refresh() {
    if (!shop.open) return;
    const {coins:balance, levels, owned} = read(select.value);
    coins.textContent = balance.toLocaleString('en');
    let affordable = 0;
    let cheapest = Infinity;
    for (const {upgrade,card,button,priceText,rankText,bonusText,shortfallText,pips} of cards) {
      const rank = upgradeRank(levels, upgrade.id);
      const price = upgradePrice(upgrade,rank);
      const max = rank === MAX_UPGRADE_RANK;
      const total = formatBonus(rank * upgrade.amount)+(upgrade.unit.startsWith('%') && !max ? '%' : '');
      const next = formatBonus((rank + 1) * upgrade.amount);
      const shortfall = price - balance;
      if (!max) cheapest = Math.min(cheapest, price);
      card.classList.toggle('shop-max',max);
      button.disabled = !owned || max || balance < price;
      if (!button.disabled) affordable++;
      button.dataset.price = String(price);
      priceText.textContent = max ? 'Max' : String(price);
      rankText.textContent = rank+' / '+MAX_UPGRADE_RANK;
      bonusText.textContent = (max ? total : total+' → '+next)+upgrade.unit;
      shortfallText.textContent = owned && !max && shortfall > 0 ? shortfall+' more coins' : '';
      button.setAttribute('aria-label',max ? upgrade.name+' max rank' :
        'Buy '+upgrade.name+' rank '+(rank+1)+' for '+price+' coins');
      button.title = !owned ? 'Unlock this survivor first' :
        max ? 'Maximum rank reached' : balance < price ? 'Need '+(price-balance)+' more coins' : '';
      pips.forEach((pip,i)=>pip.classList.toggle('filled',i<rank));
    }
    if (!owned) availability.textContent = 'Unlock this survivor to buy their upgrades.';
    else if (!Number.isFinite(cheapest)) availability.textContent = 'All tracks are at maximum rank.';
    else if (!affordable) availability.textContent = 'Next upgrade in '+(cheapest-balance)+' coins.';
    else availability.textContent = affordable+' '+(affordable===1 ? 'upgrade' : 'upgrades')+' within your budget.';
  }

  function showHero() {
    const hero = heroes.find(hero=>hero.id===select.value)!;
    sprite.style.setProperty('--portrait',menuPortraitPosition(hero.frame));
    shop.style.setProperty('--portrait-flag',hero.flag);
    shop.style.setProperty('--shop-hero-color',hero.color);
    status.textContent = '';
    refresh();
  }

  function open(hero:string, fixed:boolean) {
    if (shop.open) return;
    select.value = hero;
    select.disabled = fixed;
    shop.showModal();
    shop.scrollTop = 0;
    showHero();
    if (fixed) back.focus({preventScroll:true});
  }
  document.querySelector('#openUpgradeShop')!.addEventListener('click',()=>open(selectedHero(),false),options);
  select.addEventListener('change',showHero,options);
  return {refresh,openFor:(hero:string)=>open(hero,true)};
}
