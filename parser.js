// @todo: напишите здесь код парсера

function parsePage() {

    ////собираем МЕТА-информацию о странице сайта
    const meta = {};

    const headMeta = document.querySelector('head');

    const titleElement = headMeta.querySelector('title').textContent.trim().split('—');

    meta.title = titleElement[0].trim();

    meta.description = headMeta.querySelector('meta[name="description"]').getAttribute('content');

    meta.keywords = headMeta.querySelector('meta[name="keywords"]').getAttribute('content')
                    .split(',')
                    .map(word => word.trim());

    meta.language = document.querySelector('html').getAttribute('lang');

    meta.opengraph = {};

    const ogTags = headMeta.querySelectorAll('meta[property^="og:"]');

    ogTags.forEach(tag => {
        const property = tag.getAttribute('property').replace('og:', '');
        const content = tag.getAttribute('content');
        meta.opengraph[property] = content;
    });

    const ogTitleParts = meta.opengraph.title.trim().split('—');

    meta.opengraph.title = ogTitleParts[0].trim();



    ////собираем информацию о ПРОДУКТЕ из карточки товара
    const product = {};
	
	product.id = document.querySelector('.product').dataset.id;
	
	product.name = document.querySelector('h1').textContent;
	
	let isLiked = false;
	
	if (document.querySelector('.like .active')) {
		isLiked = true;
	}
	
	product.isLiked = isLiked;
	
	const priceContainer = document.querySelector('.price');
	
	product.price = Number(priceContainer.firstChild.textContent.trim().slice(1));
	
	product.oldPrice = Number(priceContainer.children[0].textContent.trim().slice(1));
		
	if ((product.oldPrice - product.price) > 0 ) {
		product.discount = product.oldPrice - product.price;
	} else {
		product.discount = '0%';
	}	
	
	product.discountPercent = `${(parseInt(product.discount) / product.oldPrice * 100).toFixed(2)}%`;
		
	////определяем валюту
	let previewCurrency = priceContainer.firstChild.textContent.trim().substring(0, 1);

    function determineCurrency(currency) {
        switch (currency) {
            case '₽':
                return 'RUB';
                break;	
                
            case '$':
                return 'USD';
                break;
                
            case '€':
                return 'EUR';
                break;
	    }
    }

    product.currency = determineCurrency(previewCurrency);

	
	////собираем свойства из карточки товара
	const propertiesList = document.querySelector('.properties');
	
	const properties = {};
	
	const listItems = propertiesList.querySelectorAll('li');
	
	listItems.forEach(item => {
		const spanItems = item.querySelectorAll('span');
		
		const key = spanItems[0]?.textContent.trim(); //ключ - 1й span
		const value =spanItems[1]?.textContent.trim(); //значение - 2й span 
		
		if (key && value) {
			properties[key] = value;
		}			
	})
	
	product.properties = properties;
	
	////собираем полное описание товара вместе с разметкой
	const origDescription = document.querySelector('.description');
	
	const clonedDesc = origDescription.cloneNode(true);
	
	clonedDesc.querySelector('h3').removeAttribute('class');

	product.description = clonedDesc.innerHTML.trim();
	
	
	////собираем массивы бирок, категорий, скидок
	const tags = document.querySelectorAll('.tags span');
	
	const tagItems = {
		category: [],
		discount: [],
		label: []
	};

	tags.forEach(tag => {
		const tagText = tag.textContent.trim();		
		
		if (tag.classList.contains('green')) {
			tagItems.category.push(tagText);
		} else if (tag.classList.contains('blue')) {
			tagItems.label.push(tagText);
		} else if (tag.classList.contains('red')) {
			tagItems.discount.push(tagText);
		}
	});
	
	product.tags = tagItems;
		
	
	////собираем атрибуты изображений в превью
	const previewContainer = document.querySelector('.preview');

	//находим все кнопки с миниатюрами изображений в превью
    const thumbnails = previewContainer.querySelectorAll('nav button img');

	//находим изображение по умолчанию в превью (основное) и его атрибуты
	const defaultImg = previewContainer.querySelector('figure img');
    const firstThumbnail = thumbnails[0];
	const defaultFullSrc = defaultImg.src;
	const defaultAlt = firstThumbnail.alt;
			
	//инициализируем массив, начиная с основного изображения
	const images = [{
		preview: defaultFullSrc.replace('600?', '92x66?'), //меняем ссылку основного изображения на ссылку его миниатюры
		full: defaultFullSrc,
		alt: defaultAlt
	}];
	
	//добавляем все миниатюры в images
	thumbnails.forEach(thumbnail => {		
		const thumbnailSrc = thumbnail.src;
		const mainSrc = thumbnail.dataset.src;		
		const altTxt = thumbnail.alt;
		
		const isDuplicate = images.some(img => img.full === mainSrc);
		
		if (!isDuplicate) {
			images.push({
				preview: thumbnailSrc,
				full: mainSrc,
				alt: altTxt
			});		
		}
	});
	
	product.images = images;


    ////собираем информацию о ДОПОЛНИТЕЛЬНЫХ товарах
    const suggested = [];

    const suggestedList = document.querySelectorAll('.suggested .items article');

    suggestedList.forEach(card => {
        const suggestedInfo = {};
        const suggestedPrice = card.querySelector('b').textContent.trim();
        const suggestedCurrency = suggestedPrice.substring(0, 1);
        suggestedInfo['name'] = card.querySelector('h3').textContent.trim();
        suggestedInfo['description'] = card.querySelector('p').textContent.trim();
        suggestedInfo['image'] = card.querySelector('img').src;
        suggestedInfo['price'] = suggestedPrice.slice(1);
        suggestedInfo['currency'] = determineCurrency(suggestedCurrency);

        suggested.push(suggestedInfo);
    });
    

    ////собираем информацию об ОБЗОРАХ на товары
    const reviews = [];

    const reviewsList = document.querySelectorAll('.reviews .items article');

    reviewsList.forEach(card => {
        const reviewInfo = {};

        //считаем рейтинг товара из обзора
        const rating = card.querySelectorAll('.rating span');
        
        let stars = 0;
        rating.forEach(star => {
            
            if (star.className === 'filled') {
                stars += 1;
            }            
        });

        reviewInfo['rating'] = stars;

        //заголовок обзора
        reviewInfo['title'] = card.querySelector('.title').textContent.trim();

        //описание обзора
        reviewInfo['description'] = card.querySelector('p').textContent.trim();

        //собираем информацию об авторе обзора
        const reviewAuthor = {};

        reviewAuthor.avatar = card.querySelector('.author img').src;
        reviewAuthor.name = card.querySelector('.author span').textContent.trim();

        reviewInfo['author'] = reviewAuthor;

        //дата обзора на товар
        reviewInfo['date'] = card.querySelector('.author i').textContent.trim().replaceAll('/', '.');

        reviews.push(reviewInfo);
    });

    return {
        meta,
        product,
        suggested,
        reviews
    };
}

window.parsePage = parsePage;